// Prints a link that lets the owner of an account choose a new password
import dotenv from 'dotenv'
dotenv.config({ quiet: true })
import { createPasswordReset } from '@services/passwordResetService'

const email = process.argv[2]
const token = email ? createPasswordReset(email) : null
if (token) {
  const url = new URL('/reset-password', process.env.APP_URL || 'http://localhost:5173')
  url.searchParams.set('token', token)
  console.log(`Valid once, for 24 hours:\n${url}`)
} else {
  console.error(email ? `No account for ${email}` : 'Give the email of the account')
  process.exitCode = 1
}
