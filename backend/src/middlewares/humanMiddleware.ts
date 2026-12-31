import { Request, Response, NextFunction } from 'express'
import { checkProof } from '@services/challengeService'
import { EmailRequestInput } from '@shared-types/AuthSchemas'
import AppError from '@utils/AppError'

// After the validation of the body
export const humanMiddleware = (
  req: Request<Record<string, string>, unknown, EmailRequestInput>,
  res: Response,
  next: NextFunction,
): void => {
  if (!checkProof(req.body.proof))
    return next(new AppError('Vérification expirée, veuillez réessayer', 400))
  next()
}
