import { Request, Response } from 'express'
import {
  changePassword,
  checkCredentials,
  createUser,
  deleteUser,
  setNickname,
} from '@services/authService'
import {
  createSession,
  deleteSession,
  deleteUserSessions,
  readSession,
} from '@services/sessionService'
import { resetPassword } from '@services/passwordResetService'
import { createInvitation, isRegistrationOpen } from '@services/invitationService'
import { AuthLocals } from '@shared-types/AuthLocals'
import {
  ChangePasswordInput,
  DeleteAccountInput,
  LoginInput,
  ProfileInput,
  RegisterInput,
  ResetPasswordInput,
} from '@shared-types/AuthSchemas'
import AppError from '@utils/AppError'
import { clearSessionCookie, getSessionToken, setSessionCookie } from '@utils/sessionCookie'

export const register = async (
  req: Request<Record<string, string>, unknown, RegisterInput>,
  res: Response,
) => {
  const user = await createUser(req.body.email, req.body.password, req.body.invitation)
  setSessionCookie(res, createSession(user.id))
  res.json({ user })
}

export const login = async (
  req: Request<Record<string, string>, unknown, LoginInput>,
  res: Response,
) => {
  const user = await checkCredentials(req.body.email, req.body.password)
  setSessionCookie(res, createSession(user.id))
  res.json({ user })
}

export const resetForgottenPassword = async (
  req: Request<Record<string, string>, unknown, ResetPasswordInput>,
  res: Response,
) => {
  const user = await resetPassword(req.body.token, req.body.password)
  setSessionCookie(res, createSession(user.id))
  res.json({ user })
}

export const logout = (req: Request, res: Response) => {
  const token = getSessionToken(req)
  if (token) deleteSession(token)
  clearSessionCookie(res)
  res.status(204).end()
}

export const logoutAll = (req: Request, res: Response<unknown, AuthLocals>) => {
  deleteUserSessions(res.locals.user.id)
  clearSessionCookie(res)
  res.status(204).end()
}

// Answers null to a guest rather than a 401: the front-end asks at every page load
export const getMe = (req: Request, res: Response) => {
  const token = getSessionToken(req)
  const session = token ? readSession(token) : null
  if (token && session?.renewed) setSessionCookie(res, token)
  res.json({ user: session?.user ?? null, registrationOpen: isRegistrationOpen() })
}

export const invite = (req: Request, res: Response<unknown, AuthLocals>) => {
  if (!res.locals.user.isAdmin) throw new AppError('Réservé à l’administrateur', 403)
  res.status(201).json({ invitation: createInvitation() })
}

type LoggedInRequest<Body> = Request<Record<string, string>, unknown, Body>

export const updateMe = (
  req: LoggedInRequest<ProfileInput>,
  res: Response<unknown, AuthLocals>,
) => {
  res.json({ user: setNickname(res.locals.user.id, req.body.nickname) })
}

// Closes the sessions of the other devices, and replaces the one of this device
export const updatePassword = async (
  req: LoggedInRequest<ChangePasswordInput>,
  res: Response<unknown, AuthLocals>,
) => {
  const { id } = res.locals.user
  await changePassword(id, req.body.currentPassword, req.body.newPassword)
  deleteUserSessions(id)
  setSessionCookie(res, createSession(id))
  res.status(204).end()
}

export const deleteMe = async (
  req: LoggedInRequest<DeleteAccountInput>,
  res: Response<unknown, AuthLocals>,
) => {
  await deleteUser(res.locals.user.id, req.body.password)
  clearSessionCookie(res)
  res.status(204).end()
}
