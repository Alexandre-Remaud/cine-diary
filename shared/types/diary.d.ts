export type DiaryMediaType = 'movie' | 'tv'

export interface DiaryTarget {
  mediaType: DiaryMediaType
  tmdbId: number
  // null for a movie or a whole TV show, 0 for the special episodes
  seasonNumber: number | null
}

export interface DiaryEntry extends DiaryTarget {
  title: string
  posterPath: string | null
  firstWatchedAt: string
  lastWatchedAt: string
  rating: number | null
  comment: string | null
}
