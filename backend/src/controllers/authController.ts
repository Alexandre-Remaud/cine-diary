import { Request, Response } from 'express'
import { checkCredentials, createUser } from '@services/authService'
import {
  createSession,
  deleteSession,
  deleteUserSessions,
  readSession,
} from '@services/sessionService'
import { AuthLocals } from '@shared-types/AuthLocals'
import { LoginInput, RegisterInput } from '@shared-types/AuthSchemas'
import { clearSessionCookie, getSessionToken, setSessionCookie } from '@utils/sessionCookie'

export const register = async (
  req: Request<Record<string, string>, unknown, RegisterInput>,
  res: Response,
) => {
  const user = await createUser(req.body.email, req.body.password)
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
  res.json({ user: session?.user ?? null })
}
