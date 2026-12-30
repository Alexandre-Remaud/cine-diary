import { Request, Response, NextFunction } from 'express'
import { readSession } from '@services/sessionService'
import { AuthLocals } from '@shared-types/AuthLocals'
import AppError from '@utils/AppError'
import { getSessionToken, setSessionCookie } from '@utils/sessionCookie'

const authMiddleware = (
  req: Request,
  res: Response<unknown, AuthLocals>,
  next: NextFunction,
): void => {
  const token = getSessionToken(req)
  const session = token ? readSession(token) : null
  if (!token || !session) return next(new AppError('Non authentifié', 401))

  if (session.renewed) setSessionCookie(res, token)
  res.locals.user = session.user
  next()
}

export default authMiddleware
