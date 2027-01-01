import { Request, Response } from 'express'
import { getRecap, getSharedRecap } from '@services/recapService'
import { getShareToken, shareRecap, unshareRecap } from '@services/recapShareService'
import { AuthLocals } from '@shared-types/AuthLocals'
import { recapParamsSchema, sharedRecapParamsSchema } from '@shared-types/RecapSchemas'

type AuthResponse = Response<unknown, AuthLocals>

export const getRecapController = async (req: Request, res: AuthResponse) => {
  const { year } = recapParamsSchema.parse(req.params)
  const { id } = res.locals.user
  const recap = await getRecap(id, year)
  res.json({ ...recap, shareToken: getShareToken(id, year) })
}

export const getSharedRecapController = async (req: Request, res: Response) => {
  const { token } = sharedRecapParamsSchema.parse(req.params)
  res.json(await getSharedRecap(token))
}

export const shareRecapController = (req: Request, res: AuthResponse) => {
  const { year } = recapParamsSchema.parse(req.params)
  res.json({ shareToken: shareRecap(res.locals.user.id, year) })
}

export const unshareRecapController = (req: Request, res: AuthResponse) => {
  const { year } = recapParamsSchema.parse(req.params)
  unshareRecap(res.locals.user.id, year)
  res.status(204).end()
}
