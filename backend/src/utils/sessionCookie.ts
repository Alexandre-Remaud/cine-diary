import { CookieOptions, Request, Response } from 'express'
import { SESSION_TTL } from '@services/sessionService'

const NAME = 'session'

const getOptions = (): CookieOptions => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
})

export const getSessionToken = (req: Request): string | undefined => req.cookies?.[NAME]

export const setSessionCookie = (res: Response, token: string) => {
  res.cookie(NAME, token, { ...getOptions(), maxAge: SESSION_TTL })
}

export const clearSessionCookie = (res: Response) => {
  res.clearCookie(NAME, getOptions())
}
