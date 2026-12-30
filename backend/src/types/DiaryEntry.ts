import { Types } from 'mongoose'
import type { DiaryEntry as PublicDiaryEntry } from '@shared/types/diary.d.ts'

export interface DiaryEntry extends Omit<PublicDiaryEntry, 'firstWatchedAt' | 'lastWatchedAt'> {
  user: Types.ObjectId
  firstWatchedAt: Date
  lastWatchedAt: Date
}

export default DiaryEntry
