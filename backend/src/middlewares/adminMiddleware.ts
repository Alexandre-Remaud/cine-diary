import { Request, Response, NextFunction } from 'express'
import { AuthLocals } from '@shared-types/AuthLocals'
import AppError from '@utils/AppError'

// After authMiddleware
const adminMiddleware = (
  req: Request,
  res: Response<unknown, AuthLocals>,
  next: NextFunction,
): void => {
  if (!res.locals.user.isAdmin) return next(new AppError('Réservé à l’administrateur', 403))
  next()
}

export default adminMiddleware
