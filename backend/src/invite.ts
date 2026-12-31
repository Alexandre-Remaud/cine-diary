// Prints a link that lets one person create an account, even when registration is closed
import dotenv from 'dotenv'
dotenv.config({ quiet: true })
import { createInvitation } from '@services/invitationService'
import { getAppUrl } from '@services/mailService'

const url = getAppUrl('/register', { invitation: createInvitation() })
console.log(`Valid once, for 7 days:\n${url}`)
