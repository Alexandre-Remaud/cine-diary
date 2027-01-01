import { Request, Response } from 'express'
import { matchTitles } from '@services/importMatchService'
import { importEntries } from '@services/importService'
import { AuthLocals } from '@shared-types/AuthLocals'

type AuthResponse = Response<unknown, AuthLocals>

export const matchTitlesController = async (req: Request, res: AuthResponse) => {
  res.json(await matchTitles(req.body.titles))
}

export const importEntriesController = (req: Request, res: AuthResponse) => {
  res.json(importEntries(res.locals.user.id, req.body))
}
