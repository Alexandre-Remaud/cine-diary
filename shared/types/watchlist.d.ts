import type { DiaryMediaType } from './diary'

export interface WatchlistEntry {
  mediaType: DiaryMediaType
  tmdbId: number
  title: string
  posterPath: string | null
  addedAt: string
}

// An entry of the list with what a draw needs. Unknown values are null or empty.
export interface WatchlistPick extends WatchlistEntry {
  // In minutes, those of an episode for a show
  runtime: number | null
  genres: string[]
  released: boolean
}
