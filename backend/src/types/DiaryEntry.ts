import { Types } from 'mongoose'
import type { DiaryEntry as PublicDiaryEntry } from '@shared/types/diary.d.ts'

export interface DiaryEntry extends Omit<PublicDiaryEntry, 'watchedAt'> {
  user: Types.ObjectId
  watchedAt: Date
}

export default DiaryEntry
