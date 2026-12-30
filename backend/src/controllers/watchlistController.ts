import { Response, NextFunction } from 'express'
import { addToWatchlist, getWatchlist, removeFromWatchlist } from '@services/watchlistService'
import AuthenticatedRequest from '@shared-types/AuthMiddleware'
import { watchlistParamsSchema } from '@shared-types/WatchlistSchemas'
import AppError from '@utils/AppError'

export const getWatchlistController = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    if (!req.user) return next(new AppError('Non authentifié', 401))
    return res.json(await getWatchlist(req.user.id))
  } catch (err) {
    next(err)
  }
}

export const addToWatchlistController = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    if (!req.user) return next(new AppError('Non authentifié', 401))
    const media = watchlistParamsSchema.parse(req.params)
    return res.json(await addToWatchlist(req.user.id, media, req.body))
  } catch (err) {
    next(err)
  }
}

export const removeFromWatchlistController = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    if (!req.user) return next(new AppError('Non authentifié', 401))
    const media = watchlistParamsSchema.parse(req.params)
    await removeFromWatchlist(req.user.id, media)
    return res.status(204).end()
  } catch (err) {
    next(err)
  }
}
