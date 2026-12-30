import { NextFunction, Request, Response } from 'express'
import { getWatchlistPicks } from '@services/watchlistPickService'
import { addToWatchlist, getWatchlist, removeFromWatchlist } from '@services/watchlistService'
import { AuthLocals } from '@shared-types/AuthLocals'
import { watchlistParamsSchema } from '@shared-types/WatchlistSchemas'

type AuthResponse = Response<unknown, AuthLocals>

export const getWatchlistController = (req: Request, res: AuthResponse) => {
  res.json(getWatchlist(res.locals.user.id))
}

export const getWatchlistPicksController = async (
  req: Request,
  res: AuthResponse,
  next: NextFunction,
) => {
  try {
    res.json(await getWatchlistPicks(res.locals.user.id))
  } catch (err) {
    next(err)
  }
}

export const addToWatchlistController = (req: Request, res: AuthResponse) => {
  const media = watchlistParamsSchema.parse(req.params)
  res.json(addToWatchlist(res.locals.user.id, media, req.body))
}

export const removeFromWatchlistController = (req: Request, res: AuthResponse) => {
  const media = watchlistParamsSchema.parse(req.params)
  removeFromWatchlist(res.locals.user.id, media)
  res.status(204).end()
}
