import type { DiaryMediaType } from '@shared/types/diary.d.ts'

// An ISO date, or null when the export does not tell it
export type Viewing = string | null

export interface ImportSeason {
  // The viewings of each episode, by number
  episodes: Map<number, Viewing[]>
  rating: number | null
}

// A title as the export describes it, before it is found on TMDB
export interface ImportTitle {
  mediaType: DiaryMediaType
  tmdbId: number | null
  title: string
  year: number | null
  // Of the movie, or of the whole show. Empty when it was not watched.
  viewings: Viewing[]
  rating: number | null
  comment: string | null
  // Since when it is to watch
  listedAt: string | null
  // Only for the shows
  seasons: Map<number, ImportSeason>
}

export const createTitle = (
  target: Pick<ImportTitle, 'mediaType' | 'tmdbId' | 'title' | 'year'>,
): ImportTitle => ({
  ...target,
  viewings: [],
  rating: null,
  comment: null,
  listedAt: null,
  seasons: new Map(),
})

export const isWatched = ({ viewings, rating, seasons }: ImportTitle) =>
  viewings.length > 0 || rating !== null || seasons.size > 0
