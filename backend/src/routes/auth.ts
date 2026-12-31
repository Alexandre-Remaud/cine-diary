import express from 'express'
import adminMiddleware from '@middlewares/adminMiddleware'
import authMiddleware from '@middlewares/authMiddleware'
import { validate } from '@middlewares/validate'
import {
  loginRateLimiter,
  passwordRateLimiter,
  registerRateLimiter,
} from '@middlewares/rateLimiters'
import {
  login,
  register,
  getMe,
  logout,
  logoutAll,
  updateMe,
  updatePassword,
  resetForgottenPassword,
  invite,
  deleteMe,
} from '@controllers/authController'
import {
  changePasswordSchema,
  deleteAccountSchema,
  loginSchema,
  profileSchema,
  registerSchema,
  resetPasswordSchema,
} from '@shared-types/AuthSchemas'

const router = express.Router()

router.post('/register', registerRateLimiter, validate(registerSchema), register)

router.post('/login', loginRateLimiter, validate(loginSchema), login)

router.post(
  '/reset-password',
  passwordRateLimiter,
  validate(resetPasswordSchema),
  resetForgottenPassword,
)

router.post('/logout', logout)

router.post('/logout-all', authMiddleware, logoutAll)

router.post('/invitations', authMiddleware, adminMiddleware, invite)

router.get('/me', getMe)

router.patch('/me', authMiddleware, validate(profileSchema), updateMe)

router.delete('/me', passwordRateLimiter, authMiddleware, validate(deleteAccountSchema), deleteMe)

router.put(
  '/password',
  passwordRateLimiter,
  authMiddleware,
  validate(changePasswordSchema),
  updatePassword,
)

export default router
