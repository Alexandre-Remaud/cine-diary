import { Request, Response } from 'express'
import {
  deleteDiaryEntry,
  getDiary,
  rewatchDiaryEntry,
  saveDiaryEntry,
  setDiaryDates,
} from '@services/diaryService'
import { AuthLocals } from '@shared-types/AuthLocals'
import { diaryParamsSchema } from '@shared-types/DiarySchemas'

type AuthResponse = Response<unknown, AuthLocals>

export const getDiaryController = (req: Request, res: AuthResponse) => {
  res.json(getDiary(res.locals.user.id))
}

export const saveDiaryEntryController = (req: Request, res: AuthResponse) => {
  const media = diaryParamsSchema.parse(req.params)
  res.json(saveDiaryEntry(res.locals.user.id, media, req.body))
}

export const rewatchDiaryEntryController = (req: Request, res: AuthResponse) => {
  const media = diaryParamsSchema.parse(req.params)
  res.json(rewatchDiaryEntry(res.locals.user.id, media))
}

export const setDiaryDatesController = (req: Request, res: AuthResponse) => {
  const media = diaryParamsSchema.parse(req.params)
  res.json(setDiaryDates(res.locals.user.id, media, req.body))
}

export const deleteDiaryEntryController = (req: Request, res: AuthResponse) => {
  const media = diaryParamsSchema.parse(req.params)
  deleteDiaryEntry(res.locals.user.id, media)
  res.status(204).end()
}
