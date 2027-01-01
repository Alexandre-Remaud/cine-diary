import { randomBytes } from 'node:crypto'
import { and, eq } from 'drizzle-orm'
import { db } from '@db/client'
import { recapShares } from '@db/schema'

const isShare = (userId: number, year: number) =>
  and(eq(recapShares.userId, userId), eq(recapShares.year, year))

export const getShareToken = (userId: number, year: number): string | null =>
  db.select().from(recapShares).where(isShare(userId, year)).get()?.token ?? null

// Keeps the link of a recap already shared
export const shareRecap = (userId: number, year: number): string => {
  const token = randomBytes(16).toString('base64url')
  db.insert(recapShares).values({ userId, year, token }).onConflictDoNothing().run()
  return getShareToken(userId, year)!
}

// The link stops working for good: sharing again makes another one
export const unshareRecap = (userId: number, year: number): void => {
  db.delete(recapShares).where(isShare(userId, year)).run()
}

export const findShare = (token: string) =>
  db.select().from(recapShares).where(eq(recapShares.token, token)).get()
