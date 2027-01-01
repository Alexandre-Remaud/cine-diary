import express from 'express'
import authMiddleware from '@middlewares/authMiddleware'
import { sharedRecapRateLimiter } from '@middlewares/rateLimiters'
import {
  getRecapController,
  getSharedRecapController,
  shareRecapController,
  unshareRecapController,
} from '@controllers/recapController'

const router = express.Router()

// The only route open to guests: the token stands for the choice of the author
router.get('/shared/:token', sharedRecapRateLimiter, getSharedRecapController)

router.use(authMiddleware)

router.get('/:year', getRecapController)
router.put('/:year/share', shareRecapController)
router.delete('/:year/share', unshareRecapController)

export default router
