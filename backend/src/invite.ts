// Prints a link that lets one person create an account, even when registration is closed
import dotenv from 'dotenv'
dotenv.config({ quiet: true })
import { createInvitation } from '@services/invitationService'

const url = new URL('/register', process.env.APP_URL || 'http://localhost:5173')
url.searchParams.set('invitation', createInvitation())
console.log(`Valid once, for 7 days:\n${url}`)
