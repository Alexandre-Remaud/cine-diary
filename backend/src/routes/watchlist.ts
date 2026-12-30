import express from 'express'
import authMiddleware from '@middlewares/authMiddleware'
import { validate } from '@middlewares/validate'
import {
  addToWatchlistController,
  getWatchlistController,
  getWatchlistPicksController,
  removeFromWatchlistController,
} from '@controllers/watchlistController'
import { watchlistEntrySchema } from '@shared-types/WatchlistSchemas'

const router = express.Router()

router.use(authMiddleware)

router.get('/', getWatchlistController)
router.get('/picks', getWatchlistPicksController)
router.put('/:mediaType/:tmdbId', validate(watchlistEntrySchema), addToWatchlistController)
router.delete('/:mediaType/:tmdbId', removeFromWatchlistController)

export default router
