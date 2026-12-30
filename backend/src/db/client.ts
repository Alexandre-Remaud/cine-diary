import { mkdirSync } from 'node:fs'
import path from 'node:path'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { startBackups } from './backup'
import { BACKEND_DIR, BACKUP_DIR, DATABASE_LOCATION, IN_MEMORY } from './paths'

const onDisk = DATABASE_LOCATION !== IN_MEMORY
if (onDisk) mkdirSync(path.dirname(DATABASE_LOCATION), { recursive: true })

const sqlite = new Database(DATABASE_LOCATION)
sqlite.pragma('journal_mode = WAL')
sqlite.pragma('foreign_keys = ON')

export const db = drizzle(sqlite)

// Before the migrations, so that the first copy can undo them
if (onDisk && BACKUP_DIR) startBackups(sqlite, BACKUP_DIR)

migrate(db, { migrationsFolder: path.join(BACKEND_DIR, 'drizzle') })
