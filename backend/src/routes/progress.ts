import express from 'express'
import authMiddleware from '@middlewares/authMiddleware'
import { validate } from '@middlewares/validate'
import {
  abandonShowController,
  getProgressController,
  removeProgressController,
  resumeShowController,
  setProgressController,
} from '@controllers/progressController'
import { progressEntrySchema } from '@shared-types/ProgressSchemas'

const router = express.Router()

router.use(authMiddleware)

router.get('/', getProgressController)
router.put('/:tmdbId', validate(progressEntrySchema), setProgressController)
router.delete('/:tmdbId', removeProgressController)
router.put('/:tmdbId/abandoned', abandonShowController)
router.delete('/:tmdbId/abandoned', resumeShowController)

export default router
