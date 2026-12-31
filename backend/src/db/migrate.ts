import type Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'

// Drizzle runs the migrations in a transaction, where SQLite ignores the `PRAGMA foreign_keys=OFF`
// that it writes in them. Rebuilding a table would then delete all the rows that refer to it.
export const migrateDatabase = (sqlite: Database.Database, migrationsFolder: string): void => {
  sqlite.pragma('foreign_keys = OFF')
  migrate(drizzle(sqlite), { migrationsFolder })
  sqlite.pragma('foreign_keys = ON')
}
