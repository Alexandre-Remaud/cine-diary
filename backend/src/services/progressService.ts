import { and, desc, eq } from 'drizzle-orm'
import { db } from '@db/client'
import { showProgress } from '@db/schema'
import { ProgressEntryInput } from '@shared-types/ProgressSchemas'
import AppError from '@utils/AppError'

export type ShowProgress = typeof showProgress.$inferSelect

const isShow = (userId: number, tmdbId: number) =>
  and(eq(showProgress.userId, userId), eq(showProgress.tmdbId, tmdbId))

export const getProgress = (userId: number): ShowProgress[] =>
  db
    .select()
    .from(showProgress)
    .where(eq(showProgress.userId, userId))
    .orderBy(desc(showProgress.updatedAt))
    .all()

// Watching a show again takes it out of the abandoned ones
export const setProgress = (
  userId: number,
  tmdbId: number,
  input: ProgressEntryInput,
): ShowProgress => {
  const values = { ...input, updatedAt: new Date(), abandonedAt: null }
  return db
    .insert(showProgress)
    .values({ userId, tmdbId, ...values })
    .onConflictDoUpdate({ target: [showProgress.userId, showProgress.tmdbId], set: values })
    .returning()
    .get()
}

export const setAbandoned = (userId: number, tmdbId: number, abandoned: boolean): ShowProgress => {
  // Resumed, the show comes back first
  const values = abandoned
    ? { abandonedAt: new Date() }
    : { abandonedAt: null, updatedAt: new Date() }
  const progress = db
    .update(showProgress)
    .set(values)
    .where(isShow(userId, tmdbId))
    .returning()
    .get()
  if (!progress) throw new AppError('Cette série n’est pas dans vos séries en cours', 404)
  return progress
}

// Does nothing when the show is not in progress
export const removeProgress = (userId: number, tmdbId: number): void => {
  db.delete(showProgress).where(isShow(userId, tmdbId)).run()
}

// Never goes back: an older season can be added to the diary at any time
export const completeSeason = (
  userId: number,
  tmdbId: number,
  { seasonNumber, title, posterPath }: Omit<ProgressEntryInput, 'episodeNumber'>,
): void => {
  const current = db.select().from(showProgress).where(isShow(userId, tmdbId)).get()
  if (current && current.seasonNumber > seasonNumber) return
  // Rating the season at which a show was abandoned neither resumes it nor moves its episode
  if (current?.abandonedAt && current.seasonNumber === seasonNumber) return
  setProgress(userId, tmdbId, {
    title,
    // The one given is the poster of the season
    posterPath: current ? current.posterPath : posterPath,
    seasonNumber,
    episodeNumber: null,
  })
}
