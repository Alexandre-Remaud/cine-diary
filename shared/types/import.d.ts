import type { DiaryEntry, DiaryMediaType } from './diary'
import type { ProgressEntry } from './progress'
import type { WatchlistEntry } from './watchlist'

// A title of an export, to find on TMDB: by its id when the export gives it
export interface ImportQuery {
  mediaType: DiaryMediaType
  tmdbId: number | null
  title: string
  year: number | null
}

export interface ImportSeasonMatch {
  seasonNumber: number
  episodeCount: number
  aired: boolean
  posterPath: string | null
}

export interface ImportMatch {
  // Letterboxd lists some mini-series as movies
  mediaType: DiaryMediaType
  tmdbId: number
  title: string
  posterPath: string | null
  seasons: ImportSeasonMatch[]
}

export interface ImportProgress
  extends Pick<
    ProgressEntry,
    'tmdbId' | 'title' | 'posterPath' | 'seasonNumber' | 'episodeNumber'
  > {
  updatedAt: string
  abandoned: boolean
}

export interface ImportBatch {
  progress: ImportProgress[]
  diary: DiaryEntry[]
  watchlist: WatchlistEntry[]
}

// What was added. `kept` counts the titles already there, left as they were.
export interface ImportResult {
  progress: number
  diary: number
  watchlist: number
  kept: number
}
