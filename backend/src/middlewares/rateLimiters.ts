import { rateLimit } from 'express-rate-limit'
import AppError from '@utils/AppError'

const MINUTE_MS = 60_000

const createRateLimiter = (limit: number, windowMs: number, message: string) =>
  rateLimit({
    windowMs,
    limit,
    handler: (req, res, next) => {
      next(new AppError(message, 429))
    },
    standardHeaders: true,
    legacyHeaders: false,
  })

export const loginRateLimiter = createRateLimiter(
  5,
  MINUTE_MS,
  'Trop de tentatives de connexion, réessayez plus tard',
)

export const registerRateLimiter = createRateLimiter(
  10,
  60 * MINUTE_MS,
  'Trop d’inscriptions, réessayez plus tard',
)

export const mailRateLimiter = createRateLimiter(
  10,
  60 * MINUTE_MS,
  'Trop de demandes, réessayez dans une heure',
)

// Shared by the routes that ask a logged in user for their password again, and by its reset
export const passwordRateLimiter = createRateLimiter(
  5,
  MINUTE_MS,
  'Trop de tentatives, réessayez dans une minute',
)

export const tmdbRateLimiter = createRateLimiter(
  200,
  MINUTE_MS,
  'Trop de requêtes, réessayez dans une minute',
)

// An import is made of many small requests
export const importRateLimiter = createRateLimiter(
  200,
  MINUTE_MS,
  'Trop de requêtes, réessayez dans une minute',
)

// Open to everyone, and may have to ask TMDB about the titles of the year
export const sharedRecapRateLimiter = createRateLimiter(
  30,
  MINUTE_MS,
  'Trop de requêtes, réessayez dans une minute',
)
