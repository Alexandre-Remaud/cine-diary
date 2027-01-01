import express from 'express'
import authMiddleware from '@middlewares/authMiddleware'
import { importRateLimiter } from '@middlewares/rateLimiters'
import { validate } from '@middlewares/validate'
import { importEntriesController, matchTitlesController } from '@controllers/importController'
import { importMatchSchema, importSchema } from '@shared-types/ImportSchemas'

const router = express.Router()

router.use(importRateLimiter, authMiddleware)
// A hundred long comments go over the default limit
router.use(express.json({ limit: '1mb' }))

router.post('/match', validate(importMatchSchema), matchTitlesController)
router.post('/', validate(importSchema), importEntriesController)

export default router
