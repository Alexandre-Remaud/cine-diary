import { CookieOptions, Request, Response } from 'express'
import { SESSION_TTL } from '@services/sessionService'

const isProduction = process.env.NODE_ENV === 'production'

// The prefix has the browser refuse this cookie from another site of the same domain, such as a
// neighbouring subdomain. It requires HTTPS.
const NAME = isProduction ? '__Host-session' : 'session'

const getOptions = (): CookieOptions => ({
  httpOnly: true,
  secure: isProduction,
  sameSite: 'strict',
})

export const getSessionToken = (req: Request): string | undefined => req.cookies?.[NAME]

export const setSessionCookie = (res: Response, token: string) => {
  res.cookie(NAME, token, { ...getOptions(), maxAge: SESSION_TTL })
}

export const clearSessionCookie = (res: Response) => {
  res.clearCookie(NAME, getOptions())
}
