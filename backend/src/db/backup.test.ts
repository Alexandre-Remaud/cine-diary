import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import Database from 'better-sqlite3'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createBackup, listBackups, restoreBackup, startBackups } from '@db/backup'

let root: string
let dir: string
let location: string
let sqlite: Database.Database

const open = () => {
  const database = new Database(location)
  database.pragma('journal_mode = WAL')
  database.exec('CREATE TABLE IF NOT EXISTS users (email TEXT)')
  return database
}
const addUser = (email: string) => sqlite.prepare('INSERT INTO users VALUES (?)').run(email)
const readUsers = (file: string) => {
  const database = new Database(file, { readonly: true })
  const emails = database.prepare('SELECT email FROM users').pluck().all()
  database.close()
  return emails
}

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(2026, 11, 30, 11, 0, 0) })
  root = mkdtempSync(path.join(tmpdir(), 'cinediary-'))
  dir = path.join(root, 'backups')
  location = path.join(root, 'cinediary.db')
  sqlite = open()
})

afterEach(() => {
  sqlite.close()
  rmSync(root, { recursive: true })
  vi.useRealTimers()
})

describe('createBackup', () => {
  it('copies the changes of an open database that are still in its WAL file', () => {
    addUser('a@test.fr')
    expect(createBackup(sqlite, dir)).toBe('cinediary-2026-12-30_11-00-00.db')
    expect(listBackups(dir)).toEqual(['cinediary-2026-12-30_11-00-00.db'])
    expect(readUsers(path.join(dir, 'cinediary-2026-12-30_11-00-00.db'))).toEqual(['a@test.fr'])
  })

  it('leaves out what another connection has not committed', () => {
    addUser('a@test.fr')
    const other = open()
    other.exec("BEGIN; INSERT INTO users VALUES ('b@test.fr')")
    const name = createBackup(sqlite, dir)!
    other.exec('ROLLBACK')
    other.close()
    expect(readUsers(path.join(dir, name))).toEqual(['a@test.fr'])
  })

  it('records each success, even without a new copy, but not an empty database', () => {
    const record = path.join(dir, '.last-success')
    createBackup(sqlite, dir)
    expect(existsSync(record)).toBe(false)
    addUser('a@test.fr')
    createBackup(sqlite, dir)
    rmSync(record)
    expect(createBackup(sqlite, dir)).toBeNull()
    expect(existsSync(record)).toBe(true)
  })

  it('makes a new copy only after a change, even once reopened', () => {
    addUser('a@test.fr')
    createBackup(sqlite, dir)
    vi.advanceTimersByTime(3_600_000)
    sqlite.close()
    sqlite = open()
    expect(createBackup(sqlite, dir)).toBeNull()

    addUser('b@test.fr')
    expect(createBackup(sqlite, dir)).toBe('cinediary-2026-12-30_12-00-00.db')
    expect(listBackups(dir)).toHaveLength(2)
  })

  it('makes no copy of a database without any account', () => {
    expect(createBackup(sqlite, dir)).toBeNull()
    expect(listBackups(dir)).toEqual([])
  })

  it('keeps the last 100 copies and the files it did not make', () => {
    for (let i = 0; i < 102; i++) {
      addUser(`${i}@test.fr`)
      createBackup(sqlite, dir)
      if (i === 0) writeFileSync(path.join(dir, 'notes.txt'), '')
      vi.advanceTimersByTime(3_600_000)
    }
    const backups = listBackups(dir)
    expect(backups).toHaveLength(100)
    expect(backups.at(-1)).toBe('cinediary-2026-12-30_13-00-00.db')
    expect(readdirSync(dir)).toContain('notes.txt')
  })
})

describe('startBackups', () => {
  it('makes a copy at once, then every hour, and survives a failure', () => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
    const logError = vi.spyOn(console, 'error').mockImplementation(() => {})
    addUser('a@test.fr')
    writeFileSync(dir, 'a file where the folder should be')
    startBackups(sqlite, dir)
    expect(logError).toHaveBeenCalledOnce()

    rmSync(dir)
    vi.advanceTimersByTime(3_600_000)
    expect(listBackups(dir)).toEqual(['cinediary-2026-12-30_12-00-00.db'])
    vi.restoreAllMocks()
  })
})

describe('restoreBackup', () => {
  it('puts a copy back and keeps the replaced database', () => {
    addUser('a@test.fr')
    const backup = path.join(dir, createBackup(sqlite, dir)!)
    addUser('b@test.fr')
    sqlite.close()

    const replaced = restoreBackup(backup, location)!
    expect(readUsers(location)).toEqual(['a@test.fr'])
    expect(readUsers(replaced)).toEqual(['a@test.fr', 'b@test.fr'])
  })

  it('refuses a damaged copy and leaves the database as it is', () => {
    addUser('a@test.fr')
    const backup = path.join(root, 'damaged.db')
    writeFileSync(backup, 'not a database, but long enough to be read as a header'.repeat(100))
    expect(() => restoreBackup(backup, location)).toThrow()
    expect(readUsers(location)).toEqual(['a@test.fr'])
  })
})
