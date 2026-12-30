export type DiaryMediaType = 'movie' | 'tv'

export interface DiaryTarget {
  mediaType: DiaryMediaType
  tmdbId: number
  // null for a movie or a whole TV show, 0 for the special episodes
  seasonNumber: number | null
}

// null when the date is unknown. The first viewing alone can be unknown, never the last one alone.
export interface DiaryDates {
  firstWatchedAt: string | null
  lastWatchedAt: string | null
}

export interface DiaryEntry extends DiaryTarget, DiaryDates {
  title: string
  posterPath: string | null
  rating: number | null
  comment: string | null
}
