export interface NextEpisode {
  seasonNumber: number
  episodeNumber: number
  name: string
  airDate: string | null
}

export interface ProgressEntry {
  tmdbId: number
  title: string
  posterPath: string | null
  backdropPath: string | null
  // The last episode watched, all the previous ones being watched too
  seasonNumber: number
  // null for the whole season
  episodeNumber: number | null
  // available: `next` can be watched. waiting: `next` is not out yet.
  // finished: nothing announced after the last episode watched. unknown: TMDB did not answer.
  // abandoned: the user stopped there, and `next` is not looked for.
  status: 'available' | 'waiting' | 'finished' | 'unknown' | 'abandoned'
  next: NextEpisode | null
}
