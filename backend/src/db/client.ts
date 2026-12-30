import { mkdirSync } from 'node:fs'
import path from 'node:path'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'

const BACKEND_DIR = path.resolve(__dirname, '../..')
const IN_MEMORY = ':memory:'

const file = process.env.DATABASE_FILE || 'data/cinediary.db'
const location = file === IN_MEMORY ? file : path.resolve(BACKEND_DIR, file)
if (location !== IN_MEMORY) mkdirSync(path.dirname(location), { recursive: true })

const sqlite = new Database(location)
sqlite.pragma('journal_mode = WAL')
sqlite.pragma('foreign_keys = ON')

export const db = drizzle(sqlite)

migrate(db, { migrationsFolder: path.join(BACKEND_DIR, 'drizzle') })
