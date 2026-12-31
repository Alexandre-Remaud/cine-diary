import express from 'express'
import adminMiddleware from '@middlewares/adminMiddleware'
import authMiddleware from '@middlewares/authMiddleware'
import { humanMiddleware } from '@middlewares/humanMiddleware'
import { validate } from '@middlewares/validate'
import {
  loginRateLimiter,
  mailRateLimiter,
  passwordRateLimiter,
  registerRateLimiter,
} from '@middlewares/rateLimiters'
import {
  forgotPassword,
  getChallenge,
  login,
  register,
  getMe,
  logout,
  logoutAll,
  updateMe,
  updatePassword,
  resetForgottenPassword,
  invite,
  signup,
  signupConfirmation,
  deleteMe,
} from '@controllers/authController'
import {
  changePasswordSchema,
  confirmSignupSchema,
  deleteAccountSchema,
  emailRequestSchema,
  loginSchema,
  profileSchema,
  registerSchema,
  resetPasswordSchema,
} from '@shared-types/AuthSchemas'

const router = express.Router()

router.post('/register', registerRateLimiter, validate(registerSchema), register)

router.get('/challenge', getChallenge)

router.post('/signup', mailRateLimiter, validate(emailRequestSchema), humanMiddleware, signup)

router.post(
  '/signup/confirm',
  registerRateLimiter,
  validate(confirmSignupSchema),
  signupConfirmation,
)

router.post(
  '/forgot-password',
  mailRateLimiter,
  validate(emailRequestSchema),
  humanMiddleware,
  forgotPassword,
)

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
