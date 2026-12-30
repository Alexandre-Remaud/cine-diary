import { Response, NextFunction } from 'express'
import {
  deleteDiaryEntry,
  getDiary,
  rewatchDiaryEntry,
  saveDiaryEntry,
} from '@services/diaryService'
import { removeFromWatchlist } from '@services/watchlistService'
import AuthenticatedRequest from '@shared-types/AuthMiddleware'
import { diaryParamsSchema } from '@shared-types/DiarySchemas'
import AppError from '@utils/AppError'

export const getDiaryController = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    if (!req.user) return next(new AppError('Non authentifié', 401))
    return res.json(await getDiary(req.user.id))
  } catch (err) {
    next(err)
  }
}

export const saveDiaryEntryController = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    if (!req.user) return next(new AppError('Non authentifié', 401))
    const media = diaryParamsSchema.parse(req.params)
    const entry = await saveDiaryEntry(req.user.id, media, req.body)
    // Once watched, a title is no longer to watch, but a single season is not the whole show
    const { mediaType, tmdbId, seasonNumber } = media
    if (seasonNumber === null) await removeFromWatchlist(req.user.id, { mediaType, tmdbId })
    return res.json(entry)
  } catch (err) {
    next(err)
  }
}

export const rewatchDiaryEntryController = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    if (!req.user) return next(new AppError('Non authentifié', 401))
    const media = diaryParamsSchema.parse(req.params)
    return res.json(await rewatchDiaryEntry(req.user.id, media))
  } catch (err) {
    next(err)
  }
}

export const deleteDiaryEntryController = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    if (!req.user) return next(new AppError('Non authentifié', 401))
    const media = diaryParamsSchema.parse(req.params)
    await deleteDiaryEntry(req.user.id, media)
    return res.status(204).end()
  } catch (err) {
    next(err)
  }
}
