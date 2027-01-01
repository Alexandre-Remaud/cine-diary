import { and, eq, lt } from 'drizzle-orm'
import { db } from '@db/client'
import { titleDetails } from '@db/schema'
import { getTitleLengths } from '@services/tmdbService'
import AppError from '@utils/AppError'
import type { DiaryMediaType } from '@shared/types/diary.d.ts'

const DAY_MS = 24 * 60 * 60 * 1000
const DETAILS_TTL_MS = 150 * DAY_MS
// TMDB forbids keeping its data for more than 6 months
const MAX_AGE_MS = 180 * DAY_MS
const SIMULTANEOUS_REQUESTS = 10

export type TitleDetails = typeof titleDetails.$inferSelect

export interface WatchedTitle {
  mediaType: DiaryMediaType
  tmdbId: number
  lastViewing: Date
}

const find = ({ mediaType, tmdbId }: WatchedTitle) =>
  db
    .select()
    .from(titleDetails)
    .where(and(eq(titleDetails.mediaType, mediaType), eq(titleDetails.tmdbId, tmdbId)))
    .get()

// A show may have had new episodes between the last reading and the viewing
const isFresh = (details: TitleDetails, { mediaType, lastViewing }: WatchedTitle) =>
  Date.now() - details.detailsAt.getTime() < DETAILS_TTL_MS &&
  (mediaType === 'movie' || lastViewing <= details.detailsAt)

// Asks TMDB only for the titles never read, or read too long ago. In the order of `titles`.
export const getTitleDetails = async (
  titles: WatchedTitle[],
): Promise<(TitleDetails | undefined)[]> => {
  db.delete(titleDetails)
    .where(lt(titleDetails.detailsAt, new Date(Date.now() - MAX_AGE_MS)))
    .run()

  const found = titles.map(find)
  const stale = titles.flatMap((title, index) => {
    const details = found[index]
    return details && isFresh(details, title) ? [] : [{ title, index }]
  })
  for (let start = 0; start < stale.length; start += SIMULTANEOUS_REQUESTS) {
    await Promise.all(
      stale.slice(start, start + SIMULTANEOUS_REQUESTS).map(async ({ title, index }) => {
        found[index] = (await refresh(title)) ?? found[index]
      }),
    )
  }
  return found
}

async function refresh({ mediaType, tmdbId }: WatchedTitle): Promise<TitleDetails | null> {
  try {
    const details = { ...(await readLengths(mediaType, tmdbId)), detailsAt: new Date() }
    return db
      .insert(titleDetails)
      .values({ mediaType, tmdbId, ...details })
      .onConflictDoUpdate({
        target: [titleDetails.mediaType, titleDetails.tmdbId],
        set: details,
      })
      .returning()
      .get()
  } catch {
    // Already logged by the TMDB service. One missing title must not hide the others.
    return null
  }
}

async function readLengths(type: DiaryMediaType, id: number) {
  try {
    return await getTitleLengths({ type, id })
  } catch (err) {
    // Removed from TMDB: no need to ask again at each visit
    if (err instanceof AppError && err.statusCode === 404)
      return { runtime: null, seasons: [], genres: [] }
    throw err
  }
}
