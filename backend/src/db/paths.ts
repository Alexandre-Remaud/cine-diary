import path from 'node:path'

export const BACKEND_DIR = path.resolve(__dirname, '../..')
export const IN_MEMORY = ':memory:'

const file = process.env.DATABASE_FILE || 'data/cinediary.db'
export const DATABASE_LOCATION = file === IN_MEMORY ? file : path.resolve(BACKEND_DIR, file)
// No backups without it
export const BACKUP_DIR = process.env.BACKUP_DIR
  ? path.resolve(BACKEND_DIR, process.env.BACKUP_DIR)
  : null
