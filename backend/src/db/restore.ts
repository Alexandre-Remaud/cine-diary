import dotenv from 'dotenv'
dotenv.config({ quiet: true })
import path from 'node:path'
import { listBackups, restoreBackup } from './backup'
import { BACKUP_DIR, DATABASE_LOCATION } from './paths'

const isApiRunning = () =>
  fetch(`http://localhost:${process.env.PORT || 5001}/api/health`).then(
    () => true,
    () => false,
  )

const main = async () => {
  if (!BACKUP_DIR) throw new Error('Backups are off: BACKUP_DIR is not set')
  const backups = listBackups(BACKUP_DIR)
  const name = process.argv[2]
  if (!name) {
    console.log(`Copies in ${BACKUP_DIR}, most recent first:`)
    console.log(backups.map((backup) => `  ${backup}`).join('\n') || '  none')
    console.log('To restore one, stop the API and run: pnpm db:restore <name>')
    return
  }
  if (!backups.includes(name)) throw new Error(`No copy named ${name} in ${BACKUP_DIR}`)
  // It would go on writing to the replaced file
  if (await isApiRunning()) throw new Error('Stop the API first')

  const replaced = restoreBackup(path.join(BACKUP_DIR, name), DATABASE_LOCATION)
  console.log(`${name} restored to ${DATABASE_LOCATION}`)
  if (replaced) console.log(`The previous database was kept in ${replaced}`)
}

main().catch((error: Error) => {
  console.error(error.message)
  process.exitCode = 1
})
