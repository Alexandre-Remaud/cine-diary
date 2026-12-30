import express from 'express'
import authMiddleware from '@middlewares/authMiddleware'
import { validate } from '@middlewares/validate'
import {
  deleteDiaryEntryController,
  getDiaryController,
  rewatchDiaryEntryController,
  saveDiaryEntryController,
  setDiaryDatesController,
} from '@controllers/diaryController'
import { diaryDatesSchema, diaryEntrySchema } from '@shared-types/DiarySchemas'

const router = express.Router()
const ENTRY_PATH = '/:mediaType/:tmdbId{/season/:seasonNumber}'

router.use(authMiddleware)

router.get('/', getDiaryController)
router.put(ENTRY_PATH, validate(diaryEntrySchema), saveDiaryEntryController)
router.put(`${ENTRY_PATH}/dates`, validate(diaryDatesSchema), setDiaryDatesController)
router.post(`${ENTRY_PATH}/rewatch`, rewatchDiaryEntryController)
router.delete(ENTRY_PATH, deleteDiaryEntryController)

export default router
