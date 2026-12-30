import express from 'express'
import authMiddleware from '@middlewares/authMiddleware'
import { validate } from '@middlewares/validate'
import {
  deleteDiaryEntryController,
  getDiaryController,
  saveDiaryEntryController,
} from '@controllers/diaryController'
import { diaryEntrySchema } from '@shared-types/DiarySchemas'

const router = express.Router()

router.use(authMiddleware)

router.get('/', getDiaryController)
router.put('/:mediaType/:tmdbId', validate(diaryEntrySchema), saveDiaryEntryController)
router.delete('/:mediaType/:tmdbId', deleteDiaryEntryController)

export default router
