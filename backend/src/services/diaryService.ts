import DiaryEntryModel from '@models/DiaryEntry'
import IDiaryEntry from '@shared-types/DiaryEntry'
import { DiaryEntryInput, DiaryParams } from '@shared-types/DiarySchemas'
import AppError from '@utils/AppError'
import type { DiaryEntry } from '@shared/types/diary.d.ts'

const NOT_IN_DIARY = 'Ce titre n’est pas dans votre journal'

export const getDiary = async (userId: string): Promise<DiaryEntry[]> => {
  const entries = await DiaryEntryModel.find({ user: userId }).sort({ lastWatchedAt: -1 })
  return entries.map(toPublicEntry)
}

export const saveDiaryEntry = async (
  userId: string,
  media: DiaryParams,
  input: DiaryEntryInput,
): Promise<DiaryEntry> => {
  // The dates are only set on insert: editing the rating or the comment must not move them
  const now = new Date()
  const entry = await DiaryEntryModel.findOneAndUpdate(
    { user: userId, ...media },
    { $set: input, $setOnInsert: { firstWatchedAt: now, lastWatchedAt: now } },
    { upsert: true, new: true, runValidators: true },
  )
  return toPublicEntry(entry)
}

export const rewatchDiaryEntry = async (
  userId: string,
  media: DiaryParams,
): Promise<DiaryEntry> => {
  const entry = await DiaryEntryModel.findOneAndUpdate(
    { user: userId, ...media },
    { $set: { lastWatchedAt: new Date() } },
    { new: true },
  )
  if (!entry) throw new AppError(NOT_IN_DIARY, 404)
  return toPublicEntry(entry)
}

export const deleteDiaryEntry = async (userId: string, media: DiaryParams): Promise<void> => {
  const { deletedCount } = await DiaryEntryModel.deleteOne({ user: userId, ...media })
  if (!deletedCount) throw new AppError(NOT_IN_DIARY, 404)
}

// Entries used to have a single watchedAt date, and an index allowing one entry per title
export const migrateDiary = async (): Promise<void> => {
  await DiaryEntryModel.collection.updateMany({ watchedAt: { $exists: true } }, [
    { $set: { seasonNumber: null, firstWatchedAt: '$watchedAt', lastWatchedAt: '$watchedAt' } },
    { $unset: 'watchedAt' },
  ])
  await DiaryEntryModel.syncIndexes()
}

function toPublicEntry(entry: IDiaryEntry): DiaryEntry {
  return {
    mediaType: entry.mediaType,
    tmdbId: entry.tmdbId,
    seasonNumber: entry.seasonNumber,
    title: entry.title,
    posterPath: entry.posterPath,
    firstWatchedAt: entry.firstWatchedAt.toISOString(),
    lastWatchedAt: entry.lastWatchedAt.toISOString(),
    rating: entry.rating,
    comment: entry.comment,
  }
}
