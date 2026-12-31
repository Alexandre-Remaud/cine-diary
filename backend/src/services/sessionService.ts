import { createHash, randomBytes } from 'node:crypto'
import { eq, lt } from 'drizzle-orm'
import { db } from '@db/client'
import { sessions, users } from '@db/schema'
import { publicUser } from '@services/authService'
import { PublicUser } from '@shared-types/AuthLocals'

const DAY = 24 * 60 * 60 * 1000
export const SESSION_TTL = 30 * DAY

const hash = (token: string) => createHash('sha256').update(token).digest('hex')

export const createSession = (userId: number): string => {
  const now = Date.now()
  db.delete(sessions)
    .where(lt(sessions.expiresAt, new Date(now)))
    .run()

  const token = randomBytes(32).toString('base64url')
  db.insert(sessions)
    .values({ tokenHash: hash(token), userId, expiresAt: new Date(now + SESSION_TTL) })
    .run()
  return token
}

// `renewed` tells that the expiry was pushed back, at most once a day, so the cookie must follow
export const readSession = (token: string): { user: PublicUser; renewed: boolean } | null => {
  const tokenHash = hash(token)
  const session = db
    .select({ user: publicUser, lastSeenAt: users.lastSeenAt, expiresAt: sessions.expiresAt })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(eq(sessions.tokenHash, tokenHash))
    .get()
  const timeLeft = session ? session.expiresAt.getTime() - Date.now() : 0
  if (!session || timeLeft <= 0) return null

  const now = new Date()
  if (session.lastSeenAt?.toDateString() !== now.toDateString()) {
    db.update(users).set({ lastSeenAt: now }).where(eq(users.id, session.user.id)).run()
  }

  const renewed = timeLeft < SESSION_TTL - DAY
  if (renewed) {
    db.update(sessions)
      .set({ expiresAt: new Date(Date.now() + SESSION_TTL) })
      .where(eq(sessions.tokenHash, tokenHash))
      .run()
  }
  return { user: session.user, renewed }
}

export const deleteSession = (token: string): void => {
  db.delete(sessions)
    .where(eq(sessions.tokenHash, hash(token)))
    .run()
}

export const deleteUserSessions = (userId: number): void => {
  db.delete(sessions).where(eq(sessions.userId, userId)).run()
}
