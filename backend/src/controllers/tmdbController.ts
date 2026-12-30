import { Request, Response } from 'express'
import {
  getTrendingMovies,
  getTopRatedMovies,
  getUpcomingMovies,
  getNowPlayingMovies,
  getTrendingTv,
  getAiringTodayTv,
  getOnTheAirTv,
  getPopularTv,
  getTopRatedTv,
  getDetails,
  getSeasonDetails,
  getRecommendations,
  searchMedia,
  getPerson,
  discoverMedia,
} from '@services/tmdbService'
import {
  discoverParamsSchema,
  discoverQuerySchema,
  mediaParamsSchema,
  originQuerySchema,
  personParamsSchema,
  searchQuerySchema,
  seasonParamsSchema,
} from '@shared-types/TmdbSchemas'

// Express passes on the errors, those of a rejected promise included

export const getTrendingMoviesController = async (req: Request, res: Response) => {
  res.json(await getTrendingMovies(originQuerySchema.parse(req.query).origin))
}

export const getTopRatedMoviesController = async (req: Request, res: Response) => {
  res.json(await getTopRatedMovies(originQuerySchema.parse(req.query).origin))
}

export const getUpcomingMoviesController = async (req: Request, res: Response) => {
  res.json(await getUpcomingMovies(originQuerySchema.parse(req.query).origin))
}

export const getNowPlayingMoviesController = async (req: Request, res: Response) => {
  res.json(await getNowPlayingMovies(originQuerySchema.parse(req.query).origin))
}

export const getTrendingTvController = async (_req: Request, res: Response) => {
  res.json(await getTrendingTv())
}

export const getTopRatedTvController = async (req: Request, res: Response) => {
  res.json(await getTopRatedTv(originQuerySchema.parse(req.query).origin))
}

export const getAiringTodayTvController = async (req: Request, res: Response) => {
  res.json(await getAiringTodayTv(originQuerySchema.parse(req.query).origin))
}

export const getOnTheAirTvController = async (req: Request, res: Response) => {
  res.json(await getOnTheAirTv(originQuerySchema.parse(req.query).origin))
}

export const getPopularTvController = async (req: Request, res: Response) => {
  res.json(await getPopularTv(originQuerySchema.parse(req.query).origin))
}

export const searchController = async (req: Request, res: Response) => {
  res.json(await searchMedia(searchQuerySchema.parse(req.query)))
}

export const discoverController = async (req: Request, res: Response) => {
  const params = discoverParamsSchema.parse(req.params)
  res.json(await discoverMedia({ ...params, ...discoverQuerySchema.parse(req.query) }))
}

export const getSeasonDetailsController = async (req: Request, res: Response) => {
  const { id, seasonNumber } = seasonParamsSchema.parse(req.params)
  res.json(await getSeasonDetails(id, seasonNumber))
}

export const getPersonController = async (req: Request, res: Response) => {
  res.json(await getPerson(personParamsSchema.parse(req.params).id))
}

export const getDetailsController = async (req: Request, res: Response) => {
  res.json(await getDetails(mediaParamsSchema.parse(req.params)))
}

export const getRecommendationsController = async (req: Request, res: Response) => {
  res.json(await getRecommendations(mediaParamsSchema.parse(req.params)))
}
