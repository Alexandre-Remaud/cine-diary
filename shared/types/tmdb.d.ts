export interface TmdbMovie {
  id: number
  title: string
  original_title: string
  overview: string
  release_date: string
  poster_path: string | null
  backdrop_path: string | null
  vote_average: number
  vote_count: number
  popularity: number
  adult: boolean
  genre_ids: number[]
  runtime?: number
  tagline?: string
  genres?: { id: number; name: string }[]
  production_companies?: { id: number; name: string; logo_path: string | null }[]
}

export interface TmdbTvShow {
  id: number
  name: string
  original_name: string
  overview: string
  first_air_date: string
  poster_path: string | null
  backdrop_path: string | null
  vote_average: number
  vote_count: number
  popularity: number
  genre_ids: number[]
  episode_run_time?: number[]
  last_episode_to_air?: { runtime?: number | null } | null
  number_of_seasons?: number
  number_of_episodes?: number
  seasons?: TmdbTvSeason[]
  tagline?: string
  genres?: { id: number; name: string }[]
  production_companies?: { id: number; name: string; logo_path: string | null }[]
}

export interface TmdbTvSeason {
  id: number
  season_number: number
  name: string
  overview: string
  air_date: string | null
  episode_count: number
  poster_path: string | null
  episodes?: TmdbEpisode[]
}

export interface TmdbEpisode {
  id: number
  name: string
  episode_number: number
  air_date: string | null
  overview: string
  still_path: string | null
  runtime?: number | null
}

export type TmdbMedia = TmdbMovie | TmdbTvShow

export interface TmdbCastMember {
  id: number
  name: string
  character: string
  profilePath: string | null
}

export interface TmdbProvider {
  id: number
  name: string
  logoPath: string
}

// Where a title can be watched in France, according to JustWatch
export interface TmdbWatchProviders {
  // The TMDB page that leads to the offers
  link: string
  // With a subscription, for free or with ads
  stream: TmdbProvider[]
  // To rent or to buy
  paid: TmdbProvider[]
}

// The page of a title: its TMDB record, who plays in it, its trailer and where to watch it
export type TmdbMediaDetail = TmdbMedia & {
  cast: TmdbCastMember[]
  trailerUrl: string | null
  watchProviders: TmdbWatchProviders | null
}

export interface TmdbPerson {
  id: number
  name: string
  biography: string
  birthday: string | null
  deathday: string | null
  placeOfBirth: string | null
  profilePath: string | null
  movies: TmdbMovie[]
  shows: TmdbTvShow[]
}

export type TmdbSearchType = 'all' | 'movie' | 'tv'

export interface TmdbSearchPage {
  results: TmdbMedia[]
  page: number
  totalPages: number
}

// The countries behind each of them are in the API
export type TmdbOrigin = 'anglophone' | 'europe' | 'asia'
