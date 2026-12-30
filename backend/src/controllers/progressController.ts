import { Request, Response } from 'express'
import { withNextEpisode } from '@services/nextEpisodeService'
import { getProgress, removeProgress, setAbandoned, setProgress } from '@services/progressService'
import { AuthLocals } from '@shared-types/AuthLocals'
import { progressParamsSchema } from '@shared-types/ProgressSchemas'

type AuthResponse = Response<unknown, AuthLocals>

export const getProgressController = async (req: Request, res: AuthResponse) => {
  res.json(await Promise.all(getProgress(res.locals.user.id).map(withNextEpisode)))
}

export const setProgressController = async (req: Request, res: AuthResponse) => {
  const { tmdbId } = progressParamsSchema.parse(req.params)
  res.json(await withNextEpisode(setProgress(res.locals.user.id, tmdbId, req.body)))
}

export const abandonShowController = async (req: Request, res: AuthResponse) => {
  const { tmdbId } = progressParamsSchema.parse(req.params)
  res.json(await withNextEpisode(setAbandoned(res.locals.user.id, tmdbId, true)))
}

export const resumeShowController = async (req: Request, res: AuthResponse) => {
  const { tmdbId } = progressParamsSchema.parse(req.params)
  res.json(await withNextEpisode(setAbandoned(res.locals.user.id, tmdbId, false)))
}

export const removeProgressController = (req: Request, res: AuthResponse) => {
  const { tmdbId } = progressParamsSchema.parse(req.params)
  removeProgress(res.locals.user.id, tmdbId)
  res.status(204).end()
}
