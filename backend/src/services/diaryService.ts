import DiaryEntryModel from '@models/DiaryEntry'
import IDiaryEntry from '@shared-types/DiaryEntry'
import { DiaryEntryInput, DiaryParams } from '@shared-types/DiarySchemas'
import AppError from '@utils/AppError'
import type { DiaryEntry } from '@shared/types/diary.d.ts'

export const getDiary = async (userId: string): Promise<DiaryEntry[]> => {
  const entries = await DiaryEntryModel.find({ user: userId }).sort({ watchedAt: -1 })
  return entries.map(toPublicEntry)
}

export const saveDiaryEntry = async (
  userId: string,
  media: DiaryParams,
  input: DiaryEntryInput,
): Promise<DiaryEntry> => {
  // watchedAt is only set on insert: editing the rating or the comment must not move the date
  const entry = await DiaryEntryModel.findOneAndUpdate(
    { user: userId, ...media },
    { $set: input, $setOnInsert: { watchedAt: new Date() } },
    { upsert: true, new: true, runValidators: true },
  )
  return toPublicEntry(entry)
}

export const deleteDiaryEntry = async (userId: string, media: DiaryParams): Promise<void> => {
  const { deletedCount } = await DiaryEntryModel.deleteOne({ user: userId, ...media })
  if (!deletedCount) throw new AppError('Ce titre n’est pas dans votre journal', 404)
}

function toPublicEntry(entry: IDiaryEntry): DiaryEntry {
  return {
    mediaType: entry.mediaType,
    tmdbId: entry.tmdbId,
    title: entry.title,
    posterPath: entry.posterPath,
    watchedAt: entry.watchedAt.toISOString(),
    rating: entry.rating,
    comment: entry.comment,
  }
}
