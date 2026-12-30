import type { DiaryMediaType } from './diary'

export interface WatchlistEntry {
  mediaType: DiaryMediaType
  tmdbId: number
  title: string
  posterPath: string | null
  addedAt: string
}
