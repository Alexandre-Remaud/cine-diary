import axios from 'axios'
import type {
  TmdbMovie,
  TmdbTvShow,
  TmdbMedia,
  TmdbTvSeason,
  TmdbSearchPage,
} from '@shared/types/tmdb.d.ts'
import { TMDB_MAX_PAGE, type MediaParams, type SearchQuery } from '@shared-types/TmdbSchemas'
import AppError from '@utils/AppError'

const TMDB_BASE = 'https://api.themoviedb.org/3'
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

const cache = new Map<string, { data: Promise<unknown>; expiresAt: number }>()

// Keeps the promise rather than its result, so that simultaneous calls share one request
function fetchTmdb<T>(path: string, params: object = {}): Promise<T> {
  const key = JSON.stringify([path, params])
  const cached = cache.get(key)
  if (cached && cached.expiresAt > Date.now()) return cached.data as Promise<T>

  const data = requestTmdb<T>(path, params)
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
    if (status === 404) throw new AppError('Titre introuvable', 404)
    // Never log the error itself: its request config holds the API key
    console.error(`TMDB request failed: ${path}`, status ?? (err as Error).message)
    throw new AppError('TMDB ne répond pas, réessayez dans un instant', 502)
  }
}

export const getTrendingMovies = async (): Promise<TmdbMovie[]> => {
  const { results } = await fetchTmdb<TmdbPage<TmdbMovie>>('/trending/movie/day')
  return results
}

export const getTopRatedMovies = async (): Promise<TmdbMovie[]> => {
  const { results } = await fetchTmdb<TmdbPage<TmdbMovie>>('/movie/top_rated')
  return results
}

export const getUpcomingMovies = async (): Promise<TmdbMovie[]> => {
  // Not /movie/upcoming, which also lists movies already released
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  const { results } = await fetchTmdb<TmdbPage<TmdbMovie>>('/discover/movie', {
    'primary_release_date.gte': tomorrow,
    sort_by: 'popularity.desc',
  })
  return results
}

export const getNowPlayingMovies = async (): Promise<TmdbMovie[]> => {
  const { results } = await fetchTmdb<TmdbPage<TmdbMovie>>('/movie/now_playing')
  return results
}

export const getTrendingTv = async (): Promise<TmdbTvShow[]> => {
  const { results } = await fetchTmdb<TmdbPage<TmdbTvShow>>('/trending/tv/week')
  return results
}

export const getAiringTodayTv = async (): Promise<TmdbTvShow[]> => {
  const { results } = await fetchTmdb<TmdbPage<TmdbTvShow>>('/tv/airing_today')
  return results
}

export const getOnTheAirTv = async (): Promise<TmdbTvShow[]> => {
  const { results } = await fetchTmdb<TmdbPage<TmdbTvShow>>('/tv/on_the_air')
  return results
}

export const getPopularTv = async (): Promise<TmdbTvShow[]> => {
  const { results } = await fetchTmdb<TmdbPage<TmdbTvShow>>('/tv/popular')
  return results
}

export const getTopRatedTv = async (): Promise<TmdbTvShow[]> => {
  const { results } = await fetchTmdb<TmdbPage<TmdbTvShow>>('/tv/top_rated')
  return results
}

export const searchMedia = async ({ query, type, page }: SearchQuery): Promise<TmdbSearchPage> => {
  const data = await fetchTmdb<TmdbPage<TmdbMedia & { media_type?: string }>>(
    `/search/${type === 'all' ? 'multi' : type}`,
    { query, page },
  )
  // The multi search also returns people, which have no page here
  const results = data.results.filter((result) => result.media_type !== 'person')
  return { results, page: data.page, totalPages: Math.min(data.total_pages, TMDB_MAX_PAGE) }
}

export const getDetails = ({ type, id }: MediaParams): Promise<TmdbMedia> =>
  fetchTmdb(`/${type}/${id}`)

export const getRecommendations = async ({ type, id }: MediaParams): Promise<TmdbMedia[]> => {
  const { results } = await fetchTmdb<TmdbPage<TmdbMedia>>(`/${type}/${id}/recommendations`)
  return results
}

export const getSeasonDetails = (id: number, seasonNumber: number): Promise<TmdbTvSeason> =>
  fetchTmdb(`/tv/${id}/season/${seasonNumber}`)
