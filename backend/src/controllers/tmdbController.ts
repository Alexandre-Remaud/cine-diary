import { Request, Response, NextFunction } from 'express'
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
  personParamsSchema,
  searchQuerySchema,
  seasonParamsSchema,
} from '@shared-types/TmdbSchemas'

export const getTrendingMoviesController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const movies = await getTrendingMovies()
    return res.json(movies)
  } catch (err) {
    next(err)
  }
}

export const getTopRatedMoviesController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const topRated = await getTopRatedMovies()
    return res.json(topRated)
  } catch (err) {
    next(err)
  }
}

export const getUpcomingMoviesController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const upcoming = await getUpcomingMovies()
    return res.json(upcoming)
  } catch (err) {
    next(err)
  }
}

export const getNowPlayingMoviesController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const nowPlaying = await getNowPlayingMovies()
    return res.json(nowPlaying)
  } catch (err) {
    next(err)
  }
}

export const getTrendingTvController = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const trendingTv = await getTrendingTv()
    return res.json(trendingTv)
  } catch (err) {
    next(err)
  }
}

export const getTopRatedTvController = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const topRatedTv = await getTopRatedTv()
    return res.json(topRatedTv)
  } catch (err) {
    next(err)
  }
}

export const getAiringTodayTvController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const airingTodayTv = await getAiringTodayTv()
    return res.json(airingTodayTv)
  } catch (err) {
    next(err)
  }
}

export const getOnTheAirTvController = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const onTheAirTv = await getOnTheAirTv()
    return res.json(onTheAirTv)
  } catch (err) {
    next(err)
  }
}

export const getPopularTvController = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const popularTv = await getPopularTv()
    return res.json(popularTv)
  } catch (err) {
    next(err)
  }
}

export const searchController = async (req: Request, res: Response, next: NextFunction) => {
  try {
    return res.json(await searchMedia(searchQuerySchema.parse(req.query)))
  } catch (err) {
    next(err)
  }
}

export const discoverController = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const params = discoverParamsSchema.parse(req.params)
    return res.json(await discoverMedia({ ...params, ...discoverQuerySchema.parse(req.query) }))
  } catch (err) {
    next(err)
  }
}

export const getSeasonDetailsController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id, seasonNumber } = seasonParamsSchema.parse(req.params)
    return res.json(await getSeasonDetails(id, seasonNumber))
  } catch (err) {
    next(err)
  }
}

export const getPersonController = async (req: Request, res: Response, next: NextFunction) => {
  try {
    return res.json(await getPerson(personParamsSchema.parse(req.params).id))
  } catch (err) {
    next(err)
  }
}

export const getDetailsController = async (req: Request, res: Response, next: NextFunction) => {
  try {
    return res.json(await getDetails(mediaParamsSchema.parse(req.params)))
  } catch (err) {
    next(err)
  }
}

export const getRecommendationsController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    return res.json(await getRecommendations(mediaParamsSchema.parse(req.params)))
  } catch (err) {
    next(err)
  }
}
