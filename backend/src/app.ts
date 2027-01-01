import path from 'node:path'
import cookieParser from 'cookie-parser'
import { sql } from 'drizzle-orm'
import express, { Express, Request, Response } from 'express'
import { db } from '@db/client'
import errorHandler from '@middlewares/errorHandler'
import { securityHeaders } from '@middlewares/securityHeaders'
import admin from '@routes/admin'
import auth from '@routes/auth'
import diary from '@routes/diary'
import importRoutes from '@routes/import'
import progress from '@routes/progress'
import recap from '@routes/recap'
import tmdb from '@routes/tmdb'
import watchlist from '@routes/watchlist'
import AppError from '@utils/AppError'

// The built front-end, on the same origin as the API
const serveFrontend = (app: Express, dir: string) => {
  // Vite puts a hash in these names. A missing one must not get the page instead.
  app.use(
    '/assets',
    express.static(path.join(dir, 'assets'), { immutable: true, maxAge: '1y', fallthrough: false }),
  )
  app.use(express.static(dir, { index: false }))
  app.get('/{*path}', (req, res) => {
    // A shared recap is for those who were given its link, not for the search engines
    if (req.path.startsWith('/bilan/')) res.set('X-Robots-Tag', 'noindex')
    // Else a browser could keep the page of an old version, whose files are gone
    res.sendFile('index.html', { root: dir, headers: { 'Cache-Control': 'no-cache' } })
  })
}

export const createApp = (frontendDir?: string): Express => {
  const app = express()

  // The rate limits need the address of the visitor, not the one of a local reverse proxy
  app.set('trust proxy', 'loopback, uniquelocal')
  app.disable('x-powered-by')

  app.use(securityHeaders)
  app.use(cookieParser())
  // Before the limit of the other routes on the size of a request, as it has its own
  app.use('/api/import', importRoutes)
  app.use(express.json())
  app.use('/api/auth', auth)
  app.use('/api/admin', admin)
  app.use('/api/tmdb', tmdb)
  app.use('/api/diary', diary)
  app.use('/api/watchlist', watchlist)
  app.use('/api/progress', progress)
  app.use('/api/recap', recap)
  app.get('/api/health', (req: Request, res: Response) => {
    db.get(sql`select 1`)
    res.json({ status: 'ok', version: process.env.APP_VERSION })
  })
  // Who to write to about personal data. Kept out of the code, as it belongs to the deployed site.
  app.get('/api/legal', (req: Request, res: Response) => {
    const { SITE_OWNER, MAIL_ADDRESS } = process.env
    res.json({ owner: SITE_OWNER || null, email: MAIL_ADDRESS || null })
  })
  app.use('/api', (req, res, next) => next(new AppError('Ressource introuvable', 404)))
  if (frontendDir) serveFrontend(app, frontendDir)
  app.use(errorHandler)

  return app
}
