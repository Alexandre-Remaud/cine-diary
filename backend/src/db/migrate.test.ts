import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import Database from 'better-sqlite3'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { migrateDatabase } from './migrate'
import { BACKEND_DIR } from './paths'

type Row = Record<string, unknown>
interface Journal {
  entries: { idx: number; version: string; when: number; tag: string; breakpoints: boolean }[]
}

// Every other column is filled with a 1 or its own name
const VALUES: Row = { media_type: 'movie' }

let folder: string
let journal: Journal
let sqlite: Database.Database

beforeEach(() => {
  folder = mkdtempSync(path.join(tmpdir(), 'cinediary-migrations-'))
  cpSync(path.join(BACKEND_DIR, 'drizzle'), folder, { recursive: true })
  journal = JSON.parse(readFileSync(path.join(folder, 'meta/_journal.json'), 'utf8'))
  sqlite = new Database(':memory:')
})

afterEach(() => {
  sqlite.close()
  rmSync(folder, { recursive: true })
})

const migrateTo = (entries: Journal['entries']) => {
  writeFileSync(path.join(folder, 'meta/_journal.json'), JSON.stringify({ ...journal, entries }))
  migrateDatabase(sqlite, folder)
}

const listTables = () =>
  sqlite
    .prepare<[], string>(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE '\\_\\_%' ESCAPE '\\' ORDER BY name",
    )
    .pluck()
    .all()

const readAll = () =>
  Object.fromEntries(
    listTables().map((table) => [table, sqlite.prepare<[], Row>(`SELECT * FROM ${table}`).all()]),
  )

// One row in each table that has none, so that the tables to come are covered too
const fillEmptyTables = () => {
  sqlite.pragma('foreign_keys = OFF')
  for (const table of listTables()) {
    if (sqlite.prepare(`SELECT 1 FROM ${table}`).get()) continue
    const columns = sqlite.pragma(`table_info(${table})`) as { name: string; type: string }[]
    const values = columns.map(
      ({ name, type }) => VALUES[name] ?? (/int/i.test(type) ? 1 : JSON.stringify(name)),
    )
    sqlite
      .prepare(
        `INSERT INTO ${table} (${columns.map(({ name }) => name)}) VALUES (${values.map(() => '?')})`,
      )
      .run(values)
  }
  sqlite.pragma('foreign_keys = ON')
}

// A migration that removes or changes data on purpose has to be excused here
it('keeps all the data of a used database, at every migration', () => {
  for (let count = 1; count <= journal.entries.length; count++) {
    const before = readAll()
    migrateTo(journal.entries.slice(0, count))

    const { tag } = journal.entries[count - 1]
    const after = readAll()
    for (const [table, rows] of Object.entries(before)) {
      expect(after[table], `${table} after ${tag}`).toMatchObject(rows)
    }
    fillEmptyTables()
    expect(sqlite.pragma('foreign_key_check'), `links after ${tag}`).toEqual([])
  }
  expect(sqlite.pragma('foreign_keys', { simple: true })).toBe(1)
})

it('keeps the rows that refer to a table being rebuilt', () => {
  migrateTo(journal.entries)
  fillEmptyTables()
  const before = readAll()

  // As drizzle-kit writes it when a column changes
  const last = journal.entries[journal.entries.length - 1]
  writeFileSync(
    path.join(folder, 'rebuild.sql'),
    [
      'PRAGMA foreign_keys=OFF;',
      'CREATE TABLE `__new_users` (`id` integer PRIMARY KEY NOT NULL, `email` text NOT NULL);',
      'INSERT INTO `__new_users` SELECT `id`, `email` FROM `users`;',
      'DROP TABLE `users`;',
      'ALTER TABLE `__new_users` RENAME TO `users`;',
      'PRAGMA foreign_keys=ON;',
    ].join('--> statement-breakpoint\n'),
  )
  migrateTo([
    ...journal.entries,
    { ...last, idx: last.idx + 1, when: last.when + 1, tag: 'rebuild' },
  ])

  const { users, ...others } = readAll()
  expect(users).toHaveLength(1)
  expect(others).toEqual({ ...before, users: undefined })
  expect(sqlite.pragma('foreign_key_check')).toEqual([])
})
