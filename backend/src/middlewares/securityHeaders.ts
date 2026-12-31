import { Request, Response, NextFunction } from 'express'

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  // The posters and the logos of the platforms
  "img-src 'self' data: https://image.tmdb.org",
  // Vite writes the smallest font files into the stylesheet
  "font-src 'self' data:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ')

export const securityHeaders = (req: Request, res: Response, next: NextFunction) => {
  res.set({
    'Content-Security-Policy': CONTENT_SECURITY_POLICY,
    'Referrer-Policy': 'same-origin',
    'X-Content-Type-Options': 'nosniff',
  })
  // Browsers ignore it over plain HTTP
  if (process.env.NODE_ENV === 'production')
    res.set('Strict-Transport-Security', 'max-age=31536000')
  next()
}
