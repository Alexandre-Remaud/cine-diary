import type { DiaryEntry } from './diary'

export interface SeasonLength {
  number: number
  airDate: string | null
  // Of all its episodes already out, null when unknown
  minutes: number | null
}

// A title of the year. The comments stay in the diary.
export type RecapTitle = Pick<
  DiaryEntry,
  'mediaType' | 'tmdbId' | 'seasonNumber' | 'title' | 'posterPath' | 'rating'
>

export interface Recap {
  year: number
  // Never the email: null when the user has no nickname
  nickname: string | null
  movies: number
  shows: number
  rewatched: number
  averageRating: number | null
  minutes: number
  // How many titles are missing from `minutes`
  unknownLengths: number
  // Viewings from January to December
  months: number[]
  // The most watched first
  genres: { name: string; count: number }[]
  // The best rated first
  bestMovies: RecapTitle[]
  bestShows: RecapTitle[]
}

// What only the author gets
export interface OwnRecap extends Recap {
  // The end of the public link, null while the recap is private
  shareToken: string | null
}
