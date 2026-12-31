import express from 'express'
import adminMiddleware from '@middlewares/adminMiddleware'
import authMiddleware from '@middlewares/authMiddleware'
import { getAccountsController } from '@controllers/adminController'

const router = express.Router()

router.use(authMiddleware, adminMiddleware)

router.get('/accounts', getAccountsController)

export default router
