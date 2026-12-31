import { createHash, randomBytes } from 'node:crypto'
import { eq, lt } from 'drizzle-orm'
import { db } from '@db/client'
import { invitations } from '@db/schema'

const INVITATION_TTL = 7 * 24 * 60 * 60 * 1000

const hash = (token: string) => createHash('sha256').update(token).digest('hex')

// Closed once deployed, unless REGISTRATION=open. Read at each call, for the tests.
export const isRegistrationOpen = (): boolean =>
  process.env.REGISTRATION === 'open' || process.env.NODE_ENV !== 'production'

export const createInvitation = (): string => {
  const token = randomBytes(32).toString('base64url')
  db.insert(invitations)
    .values({ tokenHash: hash(token), expiresAt: new Date(Date.now() + INVITATION_TTL) })
    .run()
  return token
}

// Tells whether it was valid. To be called in the transaction that creates the account.
export const useInvitation = (token: string): boolean => {
  db.delete(invitations).where(lt(invitations.expiresAt, new Date())).run()
  return (
    db
      .delete(invitations)
      .where(eq(invitations.tokenHash, hash(token)))
      .run().changes === 1
  )
}
