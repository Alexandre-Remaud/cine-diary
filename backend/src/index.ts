import dotenv from 'dotenv'
dotenv.config()
import express, { Request, Response } from 'express'
import auth from '@routes/auth'
import errorHandler from '@middlewares/errorHandler'
import cookieParser from 'cookie-parser'
import tmdb from '@routes/tmdb'
import diary from '@routes/diary'
import watchlist from '@routes/watchlist'
import progress from '@routes/progress'

const app = express()
const PORT = process.env.PORT || 5001

// The rate limits need the address of the visitor, not the one of a local reverse proxy
app.set('trust proxy', 'loopback, uniquelocal')

app.use(express.json())
app.use(cookieParser())
app.use('/api/auth', auth)
app.use('/api/tmdb', tmdb)
app.use('/api/diary', diary)
app.use('/api/watchlist', watchlist)
app.use('/api/progress', progress)
app.get('/api/health', (req: Request, res: Response) => {
  res.json({ status: 'ok' })
})
app.use(errorHandler)

app.listen(PORT, (err) => {
  if (err) throw err
  console.log(`Server running on port ${PORT}`)
})

export default app
