import dotenv from 'dotenv'
dotenv.config()
import express, { Request, Response } from 'express'
import corsMiddleware from './middlewares/corsMiddleware'
import mongoose from 'mongoose'
import auth from '@routes/auth'
import errorHandler from '@middlewares/errorHandler'
import cookieParser from 'cookie-parser'
import tmdb from '@routes/tmdb'
import diary from '@routes/diary'
import watchlist from '@routes/watchlist'
import { migrateDiary } from '@services/diaryService'

const app = express()
const PORT = process.env.PORT || 5000

app.use(corsMiddleware)
app.use(express.json())
app.use(cookieParser())
app.use('/api/auth', auth)
app.use('/api/tmdb', tmdb)
app.use('/api/diary', diary)
app.use('/api/watchlist', watchlist)
app.get('/api/health', (req: Request, res: Response) => {
  res.json({ status: 'ok' })
})
app.use(errorHandler)

mongoose
  .connect(process.env.MONGODB_URI as string, {
    dbName: process.env.MONGO_DB_NAME || 'cinediary',
  })
  .then(async () => {
    console.log('Connected to MongoDB')
    await migrateDiary()
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`)
    })
  })
  .catch((err) => {
    console.error('Startup error:', err)
  })

export default app
