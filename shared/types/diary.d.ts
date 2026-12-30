export type DiaryMediaType = 'movie' | 'tv'

export interface DiaryEntry {
  mediaType: DiaryMediaType
  tmdbId: number
  title: string
  posterPath: string | null
  watchedAt: string
  rating: number | null
  comment: string | null
}
