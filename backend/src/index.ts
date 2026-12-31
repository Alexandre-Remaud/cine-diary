import dotenv from 'dotenv'
dotenv.config({ quiet: true })
import path from 'node:path'
import { createApp } from './app'
import { BACKEND_DIR } from '@db/paths'

const PORT = process.env.PORT || 5001

// In development, Vite serves the front-end and forwards /api
const frontendDir =
  process.env.NODE_ENV === 'production' ? path.join(BACKEND_DIR, '../frontend/dist') : undefined

createApp(frontendDir).listen(PORT, (err) => {
  if (err) throw err
  console.log(`Server running on port ${PORT}`)
})
