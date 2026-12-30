import axios from 'axios'
import type {
  TmdbMovie,
  TmdbTvShow,
  TmdbMedia,
  TmdbTvSeason,
  TmdbSearchPage,
} from '@shared/types/tmdb.d.ts'
import { TMDB_MAX_PAGE, type SearchQuery } from '@shared-types/TmdbSchemas'

const TMDB_BASE = 'https://api.themoviedb.org/3'
const API_KEY = process.env.TMDB_API_KEY

if (!API_KEY) {
  throw new Error('TMDB_API_KEY is missing in .env')
}

const tmdbApi = axios.create({
  baseURL: TMDB_BASE,
  params: {
    api_key: API_KEY,
    language: 'fr-FR',
  },
})

export const getTrendingMovies = async (): Promise<TmdbMovie[]> => {
  const { data } = await tmdbApi.get('/trending/movie/day')
  return data.results
}

export const getTopRatedMovies = async (): Promise<TmdbMovie[]> => {
  const { data } = await tmdbApi.get('/movie/top_rated')
  return data.results
}

export const getUpcomingMovies = async (): Promise<TmdbMovie[]> => {
  const { data } = await tmdbApi.get('/movie/upcoming')
  return data.results
}

export const getNowPlayingMovies = async (): Promise<TmdbMovie[]> => {
  const { data } = await tmdbApi.get('/movie/now_playing')
  return data.results
}

export const getTrendingTv = async (): Promise<TmdbTvShow[]> => {
  const { data } = await tmdbApi.get('/trending/tv/week')
  return data.results
}

export const getAiringTodayTv = async (): Promise<TmdbTvShow[]> => {
  const { data } = await tmdbApi.get('/tv/airing_today')
  return data.results
}

export const getOnTheAirTv = async (): Promise<TmdbTvShow[]> => {
  const { data } = await tmdbApi.get('/tv/on_the_air')
  return data.results
}

export const getPopularTv = async (): Promise<TmdbTvShow[]> => {
  const { data } = await tmdbApi.get('/tv/popular')
  return data.results
}

export const getTopRatedTv = async (): Promise<TmdbTvShow[]> => {
  const { data } = await tmdbApi.get('/tv/top_rated')
  return data.results
}

export const searchMedia = async ({ query, type, page }: SearchQuery): Promise<TmdbSearchPage> => {
  const { data } = await tmdbApi.get(`/search/${type === 'all' ? 'multi' : type}`, {
    params: { query, page },
  })
  // The multi search also returns people, which have no page here
  const results = data.results.filter(
    (result: { media_type?: string }) => result.media_type !== 'person',
  )
  return { results, page: data.page, totalPages: Math.min(data.total_pages, TMDB_MAX_PAGE) }
}

export const getDetails = async (id: number, type: string): Promise<TmdbMedia> => {
  const { data } = await tmdbApi.get(`/${type}/${id}`)
  return data
}

export const getSimilar = async (id: number, type: string): Promise<TmdbMedia[]> => {
  const { data } = await tmdbApi.get(`/${type}/${id}/similar`)
  return data.results
}

export const getRecommendations = async (id: number, type: string): Promise<TmdbMedia[]> => {
  const { data } = await tmdbApi.get(`/${type}/${id}/recommendations`)
  return data.results
}

export const getSeasonDetails = async (id: string, seasonNumber: string): Promise<TmdbTvSeason> => {
  const { data } = await tmdbApi.get(`/tv/${id}/season/${seasonNumber}`)
  return data
}
