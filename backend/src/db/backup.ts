import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import path from 'node:path'
import Database from 'better-sqlite3'

const HOUR = 60 * 60 * 1000
const MAX_BACKUPS = 100
const BACKUP_NAME = /^cinediary-\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}\.db$/

// The Swedish format is the ISO one, in local time: 2026-12-30_11-27-05
const timestamp = () => new Date().toLocaleString('sv-SE').replace(' ', '_').replace(/:/g, '-')

// Most recent first
export const listBackups = (dir: string): string[] =>
  existsSync(dir)
    ? readdirSync(dir)
        .filter((name) => BACKUP_NAME.test(name))
        .sort()
        .reverse()
    : []

const hasAccounts = (sqlite: Database.Database): boolean =>
  sqlite.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'users'").get() !==
    undefined && sqlite.prepare('SELECT 1 FROM users').get() !== undefined

// `site backup` raises an alert when this file gets old
const recordSuccess = (dir: string) => writeFileSync(path.join(dir, '.last-success'), '')

// Returns the name of the new copy, or null when there is nothing new to keep
export const createBackup = (sqlite: Database.Database, dir: string): string | null => {
  // A lost database is created again, empty: it must not push out the copies of the real one
  if (!hasAccounts(sqlite)) return null

  mkdirSync(dir, { recursive: true, mode: 0o700 })
  const draft = path.join(dir, 'in-progress.tmp')
  rmSync(draft, { force: true })
  sqlite.prepare('VACUUM INTO ?').run(draft)

  const [latest] = listBackups(dir)
  if (latest && readFileSync(path.join(dir, latest)).equals(readFileSync(draft))) {
    rmSync(draft)
    recordSuccess(dir)
    return null
  }
  const name = `cinediary-${timestamp()}.db`
  renameSync(draft, path.join(dir, name))
  for (const old of listBackups(dir).slice(MAX_BACKUPS)) rmSync(path.join(dir, old))
  recordSuccess(dir)
  return name
}

export const startBackups = (sqlite: Database.Database, dir: string): void => {
  const run = () => {
    try {
      const name = createBackup(sqlite, dir)
      if (name) console.log(`Database backed up to ${path.join(dir, name)}`)
    } catch (error) {
      console.error('Database backup failed:', error)
    }
  }
  run()
  setInterval(run, HOUR).unref()
}

// The API must be stopped. Returns where the replaced database was moved, if there was one.
export const restoreBackup = (backup: string, location: string): string | null => {
  const copy = new Database(backup, { readonly: true, fileMustExist: true })
  const check = copy.pragma('quick_check', { simple: true })
  copy.close()
  if (check !== 'ok') throw new Error(`${backup} is damaged: ${check}`)

  const replaced = `${location}.replaced-${timestamp()}`
  let moved = false
  for (const suffix of ['', '-wal', '-shm']) {
    if (!existsSync(location + suffix)) continue
    renameSync(location + suffix, replaced + suffix)
    moved = true
  }
  mkdirSync(path.dirname(location), { recursive: true })
  copyFileSync(backup, location)
  return moved ? replaced : null
}
