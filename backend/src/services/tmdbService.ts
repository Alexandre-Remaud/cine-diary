import axios from 'axios'
import type {
  TmdbMovie,
  TmdbTvShow,
  TmdbMedia,
  TmdbTvSeason,
  TmdbSearchPage,
  TmdbCastMember,
  TmdbMediaDetail,
  TmdbPerson,
  TmdbProvider,
  TmdbWatchProviders,
} from '@shared/types/tmdb.d.ts'
import type { SeasonLength } from '@shared/types/recap.d.ts'
import {
  TMDB_MAX_PAGE,
  type DiscoverQuery,
  type MediaParams,
  type SearchQuery,
} from '@shared-types/TmdbSchemas'
import AppError from '@utils/AppError'

// Replaced by a fake one in the browser tests
const TMDB_BASE = process.env.TMDB_API_URL || 'https://api.themoviedb.org/3'
const API_KEY = process.env.TMDB_API_KEY
const CACHE_TTL_MS = 60 * 60 * 1000
const CACHE_MAX_ENTRIES = 500

if (!API_KEY) {
  throw new Error('TMDB_API_KEY is missing in .env')
}

const tmdbApi = axios.create({
  baseURL: TMDB_BASE,
  timeout: 10_000,
  params: {
    api_key: API_KEY,
    language: 'fr-FR',
  },
})

interface TmdbPage<T> {
  results: T[]
  page: number
  total_pages: number
}

const CAST_MAX_ENTRIES = 20
// News and talk shows: guests are not part of their cast, and they would bury the real roles
const GUEST_GENRES = [10763, 10767]

interface RawCastMember {
  id: number
  name: string
  profile_path: string | null
  character?: string
  // A show lists every role of a person over its seasons
  roles?: { character: string }[]
}

interface RawCredits {
  cast: RawCastMember[]
}

interface RawVideo {
  key: string
  site: string
  type: string
  official: boolean
  iso_639_1: string
  published_at: string
}

interface RawProvider {
  provider_id: number
  provider_name: string
  logo_path: string
  display_priority: number
}

interface RawOffers {
  link: string
  flatrate?: RawProvider[]
  free?: RawProvider[]
  ads?: RawProvider[]
  rent?: RawProvider[]
  buy?: RawProvider[]
}

type RawDetail = TmdbMedia & {
  credits?: RawCredits
  aggregate_credits?: RawCredits
  videos?: { results: RawVideo[] }
  'watch/providers'?: { results: Record<string, RawOffers | undefined> }
}

type RawFilmCredit = TmdbMedia & { media_type: 'movie' | 'tv'; adult?: boolean }

interface RawPerson {
  id: number
  name: string
  biography: string
  birthday: string | null
  deathday: string | null
  place_of_birth: string | null
  profile_path: string | null
  combined_credits?: { cast: RawFilmCredit[] }
}

const toCast = (cast: RawCastMember[]): TmdbCastMember[] =>
  cast.slice(0, CAST_MAX_ENTRIES).map(({ id, name, profile_path, character, roles }) => ({
    id,
    name,
    character:
      character ??
      roles
        ?.map((role) => role.character)
        .filter(Boolean)
        .join(', ') ??
      '',
    profilePath: profile_path,
  }))

// A French trailer if there is one, the official and latest one first. Else a teaser.
function toTrailerUrl(videos: RawVideo[]): string | null {
  const rank = ({ type, iso_639_1, official }: RawVideo) =>
    [type === 'Trailer', iso_639_1 === 'fr', official].map(Number).join('')
  const [best] = videos
    .filter(({ site, type }) => site === 'YouTube' && (type === 'Trailer' || type === 'Teaser'))
    .sort((a, b) => rank(b).localeCompare(rank(a)) || b.published_at.localeCompare(a.published_at))
  return best ? `https://www.youtube.com/watch?v=${encodeURIComponent(best.key)}` : null
}

// Without the doubles, nor the variants of a platform already listed, such as its offer with ads
function toProviders(offers: RawProvider[]): TmdbProvider[] {
  const unique = [...new Map(offers.map((offer) => [offer.provider_id, offer])).values()]
  return unique
    .filter(
      ({ provider_name }) =>
        !unique.some((other) => provider_name.startsWith(`${other.provider_name} `)),
    )
    .sort((a, b) => a.display_priority - b.display_priority)
    .map((offer) => ({
      id: offer.provider_id,
      name: offer.provider_name,
      logoPath: offer.logo_path,
    }))
}

function toWatchProviders(offers: RawOffers | undefined): TmdbWatchProviders | null {
  if (!offers) return null
  const { link, flatrate = [], free = [], ads = [], rent = [], buy = [] } = offers
  const stream = toProviders([...flatrate, ...free, ...ads])
  const paid = toProviders([...rent, ...buy])
  return stream.length || paid.length ? { link, stream, paid } : null
}

const releaseDate = (media: TmdbMedia): string =>
  ('title' in media ? media.release_date : media.first_air_date) || ''

// The most recent first. A title without a date is not out yet, or too obscure to have one.
function toFilmography(credits: RawFilmCredit[], type: 'movie' | 'tv'): TmdbMedia[] {
  const titles = credits.filter(
    (credit) =>
      credit.media_type === type &&
      !credit.adult &&
      !credit.genre_ids?.some((genre) => GUEST_GENRES.includes(genre)),
  )
  // Someone with two roles in a title is credited twice
  const unique = [...new Map(titles.map((title) => [title.id, title])).values()]
  return unique.sort((a, b) => releaseDate(b).localeCompare(releaseDate(a)))
}

// TMDB has no romance genre for shows, only a keyword
const TV_KEYWORD_GENRES: Record<number, number> = { 10749: 9840 }
// Without a floor, a handful of votes is enough to top a ranking by rating
const TOP_MIN_VOTES = 200

const cache = new Map<string, { data: Promise<unknown>; expiresAt: number }>()

// Keeps the promise rather than its result, so that simultaneous calls share one request.
// The cache holds what `shape` returns, to avoid keeping the large lists of credits whole.
function fetchTmdb<T, R = T>(
  path: string,
  params: object = {},
  shape: (data: T) => R = (data) => data as unknown as R,
): Promise<R> {
  const key = JSON.stringify([path, params])
  const cached = cache.get(key)
  if (cached && cached.expiresAt > Date.now()) return cached.data as Promise<R>

  const data = requestTmdb<T>(path, params).then(shape)
  cache.delete(key)
  cache.set(key, { data, expiresAt: Date.now() + CACHE_TTL_MS })
  if (cache.size > CACHE_MAX_ENTRIES) cache.delete(cache.keys().next().value as string)
  data.catch(() => {
    if (cache.get(key)?.data === data) cache.delete(key)
  })
  return data
}

async function requestTmdb<T>(path: string, params: object): Promise<T> {
  try {
    const { data } = await tmdbApi.get<T>(path, { params })
    return data
  } catch (err) {
    const status = axios.isAxiosError(err) ? err.response?.status : undefined
    if (status === 404) {
      throw new AppError(
        path.startsWith('/person/') ? 'Personne introuvable' : 'Titre introuvable',
        404,
      )
    }
    // Never log the error itself: its request config holds the API key
    console.error(`TMDB request failed: ${path}`, status ?? (err as Error).message)
    throw new AppError('TMDB ne répond pas, réessayez dans un instant', 502)
  }
}

// A title made by several countries is kept if one of them fits
const fromCountries = (countries: string[]) =>
  countries.length ? { with_origin_country: countries.join('|') } : {}

const POPULAR = { sort_by: 'popularity.desc' }
const TOP_RATED = { sort_by: 'vote_average.desc', 'vote_count.gte': TOP_MIN_VOTES }

const dayFromNow = (days: number): string =>
  new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)

// The ready-made lists of TMDB cannot be filtered: with an origin, the search that TMDB documents
// as their equivalent replaces them. Either way, it is a single request.
async function getList<T extends TmdbMedia>(
  path: string,
  countries: string[],
  equivalent: object,
): Promise<T[]> {
  const type = path.includes('/tv') ? 'tv' : 'movie'
  const { results } = countries.length
    ? await fetchTmdb<TmdbPage<T>>(`/discover/${type}`, {
        ...equivalent,
        ...fromCountries(countries),
      })
    : await fetchTmdb<TmdbPage<T>>(path)
  return results
}

// The trends have no such equivalent: the popular titles come closest
export const getTrendingMovies = (countries: string[]) =>
  getList<TmdbMovie>('/trending/movie/day', countries, POPULAR)

export const getTopRatedMovies = (countries: string[]) =>
  getList<TmdbMovie>('/movie/top_rated', countries, { ...TOP_RATED, without_genres: '99,10755' })

export const getUpcomingMovies = async (countries: string[]): Promise<TmdbMovie[]> => {
  // Not /movie/upcoming, which also lists movies already released
  const { results } = await fetchTmdb<TmdbPage<TmdbMovie>>('/discover/movie', {
    'primary_release_date.gte': dayFromNow(1),
    ...POPULAR,
    ...fromCountries(countries),
  })
  return results
}

export const getNowPlayingMovies = (countries: string[]) =>
  getList<TmdbMovie>('/movie/now_playing', countries, {
    ...POPULAR,
    with_release_type: '2|3',
    'release_date.gte': dayFromNow(-42),
    'release_date.lte': dayFromNow(0),
  })

export const getTrendingTv = async (): Promise<TmdbTvShow[]> => {
  const { results } = await fetchTmdb<TmdbPage<TmdbTvShow>>('/trending/tv/week')
  return results
}

export const getAiringTodayTv = (countries: string[]) =>
  getList<TmdbTvShow>('/tv/airing_today', countries, {
    ...POPULAR,
    'air_date.gte': dayFromNow(0),
    'air_date.lte': dayFromNow(0),
  })

export const getOnTheAirTv = (countries: string[]) =>
  getList<TmdbTvShow>('/tv/on_the_air', countries, {
    ...POPULAR,
    'air_date.gte': dayFromNow(0),
    'air_date.lte': dayFromNow(7),
  })

export const getPopularTv = (countries: string[]) =>
  getList<TmdbTvShow>('/tv/popular', countries, POPULAR)

export const getTopRatedTv = (countries: string[]) =>
  getList<TmdbTvShow>('/tv/top_rated', countries, TOP_RATED)

export const searchMedia = async ({ query, type, page }: SearchQuery): Promise<TmdbSearchPage> => {
  const data = await fetchTmdb<TmdbPage<TmdbMedia & { media_type?: string }>>(
    `/search/${type === 'all' ? 'multi' : type}`,
    { query, page },
  )
  // The multi search also returns people, which have no page here
  const results = data.results.filter((result) => result.media_type !== 'person')
  return { results, page: data.page, totalPages: Math.min(data.total_pages, TMDB_MAX_PAGE) }
}

// For the imports, which would push everything else out of the cache: nothing of them is kept there.
// In English, as the exports are.
export const findByTitle = async (
  type: MediaParams['type'],
  title: string,
  year: number | null,
): Promise<TmdbMedia[]> => {
  const yearParam = type === 'movie' ? 'year' : 'first_air_date_year'
  const { results } = await requestTmdb<TmdbPage<TmdbMedia>>(`/search/${type}`, {
    query: title,
    language: 'en-US',
    ...(year && { [yearParam]: year }),
  })
  return results
}

export const getRecord = ({ type, id }: MediaParams): Promise<TmdbMedia> =>
  requestTmdb(`/${type}/${id}`, {})

export const discoverMedia = async (query: DiscoverQuery): Promise<TmdbSearchPage> => {
  const { type, genre, sort, origin, page } = query
  const keyword = type === 'tv' ? TV_KEYWORD_GENRES[genre] : undefined
  const data = await fetchTmdb<TmdbPage<TmdbMedia>>(`/discover/${type}`, {
    ...(keyword ? { with_keywords: keyword } : { with_genres: genre }),
    ...(sort === 'top' ? TOP_RATED : POPULAR),
    ...fromCountries(origin),
    page,
  })
  const totalPages = Math.min(data.total_pages, TMDB_MAX_PAGE)
  return { results: data.results, page: data.page, totalPages }
}

export const getDetails = ({ type, id }: MediaParams): Promise<TmdbMediaDetail> => {
  // All of this comes with the record, in the same request. The credits of a show are those of
  // all its seasons.
  const credits = type === 'movie' ? 'credits' : 'aggregate_credits'
  return fetchTmdb<RawDetail, TmdbMediaDetail>(
    `/${type}/${id}`,
    {
      append_to_response: `${credits},videos,watch/providers`,
      // Else only the French videos, which many titles lack
      include_video_language: 'fr,en,null',
    },
    ({ credits, aggregate_credits, videos, 'watch/providers': providers, ...media }) => ({
      ...(media as TmdbMedia),
      cast: toCast((credits ?? aggregate_credits)?.cast ?? []),
      trailerUrl: toTrailerUrl(videos?.results ?? []),
      watchProviders: toWatchProviders(providers?.results.FR),
    }),
  )
}

export const getPerson = (id: number): Promise<TmdbPerson> =>
  fetchTmdb<RawPerson, TmdbPerson>(
    `/person/${id}`,
    { append_to_response: 'combined_credits' },
    (person) => {
      const credits = person.combined_credits?.cast ?? []
      return {
        id: person.id,
        name: person.name,
        biography: person.biography,
        birthday: person.birthday,
        deathday: person.deathday,
        placeOfBirth: person.place_of_birth,
        profilePath: person.profile_path,
        movies: toFilmography(credits, 'movie') as TmdbMovie[],
        shows: toFilmography(credits, 'tv') as TmdbTvShow[],
      }
    },
  )

export const getRecommendations = async ({ type, id }: MediaParams): Promise<TmdbMedia[]> => {
  const { results } = await fetchTmdb<TmdbPage<TmdbMedia>>(`/${type}/${id}/recommendations`)
  return results
}

export const getSeasonDetails = (id: number, seasonNumber: number): Promise<TmdbTvSeason> =>
  fetchTmdb(`/tv/${id}/season/${seasonNumber}`)

// TMDB adds at most this many seasons to the record of a show
const APPENDED_SEASONS = 20

type RawLengths = TmdbMedia & Record<`season/${number}`, TmdbTvSeason | undefined>

// The genres and the length of a title. Not kept in memory: the caller stores them.
export const getTitleLengths = async ({ type, id }: MediaParams) => {
  const seasons = Array.from({ length: APPENDED_SEASONS }, (_, index) => `season/${index + 1}`)
  const media = await requestTmdb<RawLengths>(
    `/${type}/${id}`,
    type === 'tv' ? { append_to_response: seasons.join(',') } : {},
  )
  return {
    runtime: (type === 'movie' && (media as TmdbMovie).runtime) || null,
    seasons: type === 'tv' ? toSeasonLengths(media as RawLengths & TmdbTvShow) : [],
    genres: media.genres?.map(({ name }) => name) ?? [],
  }
}

function toSeasonLengths(show: RawLengths & TmdbTvShow): SeasonLength[] {
  const today = dayFromNow(0)
  const seasons = (show.seasons ?? []).map((season) => ({
    ...season,
    // Those already out. Unknown for the specials, and for the seasons TMDB could not add.
    aired: show[`season/${season.season_number}`]?.episodes?.filter(
      ({ air_date: date }) => date && date <= today,
    ),
  }))
  const known = seasons.flatMap(({ aired }) => aired?.flatMap(({ runtime }) => runtime || []) ?? [])
  const average = known.length
    ? known.reduce((sum, runtime) => sum + runtime, 0) / known.length
    : show.episode_run_time?.[0] || show.last_episode_to_air?.runtime || null

  return seasons.map(({ season_number: number, air_date: airDate, episode_count, aired }) => {
    const runtimes = aired?.map(({ runtime }) => runtime || average) ?? [
      average && episode_count * average,
    ]
    const isKnown = runtimes.every((runtime) => runtime !== null)
    return {
      number,
      airDate: airDate || null,
      minutes: isKnown ? Math.round(runtimes.reduce((sum, runtime) => sum + runtime, 0)) : null,
    }
  })
}
