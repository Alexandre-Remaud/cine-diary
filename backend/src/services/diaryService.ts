import { and, desc, eq, isNull } from 'drizzle-orm'
import { db } from '@db/client'
import { diaryEntries } from '@db/schema'
import { removeFromWatchlist } from '@services/watchlistService'
import { DiaryDatesInput, DiaryEntryInput, DiaryParams } from '@shared-types/DiarySchemas'
import AppError from '@utils/AppError'
import type { DiaryEntry } from '@shared/types/diary.d.ts'

const NOT_IN_DIARY = 'Ce titre n’est pas dans votre journal'

const isTarget = (userId: number, { mediaType, tmdbId, seasonNumber }: DiaryParams) =>
  and(
    eq(diaryEntries.userId, userId),
    eq(diaryEntries.mediaType, mediaType),
    eq(diaryEntries.tmdbId, tmdbId),
    seasonNumber === null
      ? isNull(diaryEntries.seasonNumber)
      : eq(diaryEntries.seasonNumber, seasonNumber),
  )

export const getDiary = (userId: number): DiaryEntry[] =>
  db
    .select()
    .from(diaryEntries)
    .where(eq(diaryEntries.userId, userId))
    // SQLite puts the unknown dates last here
    .orderBy(desc(diaryEntries.lastWatchedAt), desc(diaryEntries.id))
    .all()
    .map(toPublicEntry)

export const saveDiaryEntry = (
  userId: number,
  media: DiaryParams,
  input: DiaryEntryInput,
): DiaryEntry =>
  db.transaction(() => {
    // Once watched, a title is no longer to watch, but a single season is not the whole show
    if (media.seasonNumber === null) removeFromWatchlist(userId, media)

    // The dates are only set on insert: editing the rating or the comment must not move them
    const updated = db
      .update(diaryEntries)
      .set(input)
      .where(isTarget(userId, media))
      .returning()
      .get()
    if (updated) return toPublicEntry(updated)

    const now = new Date()
    const inserted = db
      .insert(diaryEntries)
      .values({ userId, ...media, ...input, firstWatchedAt: now, lastWatchedAt: now })
      .returning()
      .get()
    return toPublicEntry(inserted)
  })

export const rewatchDiaryEntry = (userId: number, media: DiaryParams): DiaryEntry => {
  const entry = db
    .update(diaryEntries)
    .set({ lastWatchedAt: new Date() })
    .where(isTarget(userId, media))
    .returning()
    .get()
  if (!entry) throw new AppError(NOT_IN_DIARY, 404)
  return toPublicEntry(entry)
}

export const setDiaryDates = (
  userId: number,
  media: DiaryParams,
  dates: DiaryDatesInput,
): DiaryEntry => {
  const entry = db.update(diaryEntries).set(dates).where(isTarget(userId, media)).returning().get()
  if (!entry) throw new AppError(NOT_IN_DIARY, 404)
  return toPublicEntry(entry)
}

export const deleteDiaryEntry = (userId: number, media: DiaryParams): void => {
  const { changes } = db.delete(diaryEntries).where(isTarget(userId, media)).run()
  if (!changes) throw new AppError(NOT_IN_DIARY, 404)
}

function toPublicEntry(entry: typeof diaryEntries.$inferSelect): DiaryEntry {
  return {
    mediaType: entry.mediaType,
    tmdbId: entry.tmdbId,
    seasonNumber: entry.seasonNumber,
    title: entry.title,
    posterPath: entry.posterPath,
    firstWatchedAt: entry.firstWatchedAt?.toISOString() ?? null,
    lastWatchedAt: entry.lastWatchedAt?.toISOString() ?? null,
    rating: entry.rating,
    comment: entry.comment,
  }
}
