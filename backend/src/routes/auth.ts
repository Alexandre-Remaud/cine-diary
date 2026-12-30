import express from 'express'
import authMiddleware from '@middlewares/authMiddleware'
import { validate } from '@middlewares/validate'
import { loginRateLimiter, registerRateLimiter } from '@middlewares/rateLimiters'
import { login, register, getMe, logout, logoutAll } from '@controllers/authController'
import { loginSchema, registerSchema } from '@shared-types/AuthSchemas'

const router = express.Router()

router.post('/register', registerRateLimiter, validate(registerSchema), register)

router.post('/login', loginRateLimiter, validate(loginSchema), login)

router.post('/logout', logout)

router.post('/logout-all', authMiddleware, logoutAll)

router.get('/me', getMe)

export default router
