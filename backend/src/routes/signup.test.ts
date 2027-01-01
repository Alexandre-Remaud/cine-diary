import { createHash } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import cookieParser from 'cookie-parser'
import express from 'express'
import request from 'supertest'
import { db } from '@db/client'
import { signupRequests, users } from '@db/schema'
import errorHandler from '@middlewares/errorHandler'
import type { Challenge } from '@shared/types/challenge.d.ts'
import auth from './auth'

const send = vi.hoisted(() => vi.fn())
vi.mock('nodemailer', () => ({ createTransport: () => ({ sendMail: send }) }))
vi.mock('@middlewares/rateLimiters', () => {
  const pass = (req: unknown, res: unknown, next: () => void) => next()
  return {
    loginRateLimiter: pass,
    registerRateLimiter: pass,
    mailRateLimiter: pass,
    passwordRateLimiter: pass,
  }
})

const HOUR = 60 * 60 * 1000
const app = express().use(express.json(), cookieParser()).use('/auth', auth).use(errorHandler)
const password = 'correct-password-1'

const solve = async () => {
  const { salt, hash, signature, maxNumber }: Challenge = (
    await request(app).get('/auth/challenge')
  ).body
  for (let number = 0; number <= maxNumber; number++) {
    if (createHash('sha256').update(`${salt}.${number}`).digest('hex') === hash)
      return { salt, signature, number }
  }
  throw new Error('No solution')
}
const ask = async (path: 'signup' | 'forgot-password', email: string) =>
  request(app)
    .post(`/auth/${path}`)
    .send({ email, proof: await solve() })
const lastMail = () => send.mock.calls.at(-1)![0] as { to: string; text: string; from: object }
const lastToken = () => /token=(\S+)/.exec(lastMail().text)![1]
const confirm = (token: string, body: object = { password }) =>
  request(app)
    .post('/auth/signup/confirm')
    .send({ token, ...body })

let now = Date.now()

describe('signing up by email', () => {
  beforeEach(() => {
    // Always later than the test before, as the emails are counted by the hour
    now += 200 * HOUR
    vi.useFakeTimers({ toFake: ['Date'], now })
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('REGISTRATION', 'open')
    vi.stubEnv('APP_URL', 'https://cine.example.com')
    vi.stubEnv('SMTP_HOST', 'smtp.example.com')
    vi.stubEnv('MAIL_ADDRESS', 'contact@example.com')
    vi.stubEnv('MAIL_PASSWORD', 'secret')
    vi.spyOn(console, 'error').mockImplementation(() => {})
    send.mockReset().mockResolvedValue({})
    db.delete(users).run()
    db.delete(signupRequests).run()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it('only creates the account once the link of the email is opened', async () => {
    expect((await ask('signup', ' New@Example.com ')).status).toBe(202)
    expect(lastMail()).toMatchObject({
      to: 'new@example.com',
      from: { name: 'Déjà vu', address: 'contact@example.com' },
    })
    expect(lastMail().text).toContain('https://cine.example.com/register?token=')
    expect(db.select().from(users).all()).toEqual([])

    const token = lastToken()
    expect((await confirm(token, { password: 'weak' })).status).toBe(400)
    const created = await confirm(token)
    expect(created.body.user).toMatchObject({ email: 'new@example.com' })
    expect(created.headers['set-cookie']).toHaveLength(1)
    expect((await confirm(token)).status).toBe(400)
    expect(db.select().from(signupRequests).all()).toEqual([])
  })

  it('refuses a made up, replaced or old link', async () => {
    await ask('signup', 'new@example.com')
    const replaced = lastToken()
    await ask('signup', 'new@example.com')
    expect((await confirm('made-up')).status).toBe(400)
    expect((await confirm(replaced)).status).toBe(400)
    vi.setSystemTime(Date.now() + 25 * HOUR)
    expect((await confirm(lastToken())).status).toBe(400)
    expect(db.select().from(users).all()).toEqual([])
  })

  it('answers the same for an email that has an account, and tells its owner', async () => {
    await ask('signup', 'new@example.com')
    await confirm(lastToken())
    const again = await ask('signup', 'new@example.com')
    const other = await ask('signup', 'other@example.com')
    expect([again.status, again.body]).toEqual([other.status, other.body])
    expect(send.mock.calls[1][0].text).toContain('en a déjà un')
    expect(send.mock.calls[1][0].text).not.toContain('token=')
  })

  it('sends a link to reset the password, only to an existing account', async () => {
    await ask('signup', 'new@example.com')
    await confirm(lastToken())
    send.mockClear()

    expect((await ask('forgot-password', 'nobody@example.com')).status).toBe(202)
    expect(send).not.toHaveBeenCalled()
    expect((await ask('forgot-password', 'new@example.com')).status).toBe(202)
    expect(lastMail().text).toContain('https://cine.example.com/reset-password?token=')
    const reset = await request(app)
      .post('/auth/reset-password')
      .send({ token: lastToken(), password: 'another-password-2' })
    expect(reset.status).toBe(200)
  })

  it('refuses a missing, wrong, used or old proof', async () => {
    const post = (proof?: object) =>
      request(app).post('/auth/signup').send({ email: 'new@example.com', proof })
    const proof = await solve()
    expect((await post()).status).toBe(400)
    expect((await post({ ...proof, number: proof.number + 1 })).status).toBe(400)
    const longer = proof.salt.replace(/^\d+/, String(Date.now() + 99 * HOUR))
    expect((await post({ ...proof, salt: longer })).status).toBe(400)
    expect(send).not.toHaveBeenCalled()
    expect((await post(proof)).status).toBe(202)
    expect((await post(proof)).status).toBe(400)

    const old = await solve()
    vi.setSystemTime(Date.now() + HOUR)
    expect((await post(old)).status).toBe(400)
    expect(send).toHaveBeenCalledTimes(1)
  })

  it('does not flood an address, whose last link still works', async () => {
    for (let i = 0; i < 5; i++) expect((await ask('signup', 'new@example.com')).status).toBe(202)
    expect(send).toHaveBeenCalledTimes(3)
    expect((await confirm(lastToken())).status).toBe(200)
  })

  it('stops sending when there are too many emails in all', async () => {
    for (let i = 0; i < 60; i++) await ask('signup', `${i}@example.com`)
    expect((await ask('signup', 'new@example.com')).status).toBe(503)
    expect(send).toHaveBeenCalledTimes(60)
    vi.setSystemTime(Date.now() + HOUR)
    expect((await ask('signup', 'new@example.com')).status).toBe(202)
    // The 62 requests take about 5 seconds on a busy machine of the CI
  }, 20_000)

  it('says when the email cannot be sent, except for a forgotten password', async () => {
    await ask('signup', 'new@example.com')
    await confirm(lastToken())
    send.mockRejectedValue(new Error('down'))
    expect((await ask('signup', 'other@example.com')).status).toBe(503)
    expect((await ask('forgot-password', 'new@example.com')).status).toBe(202)
  })

  it('sends nothing while registration is closed or without a mailbox', async () => {
    vi.stubEnv('REGISTRATION', '')
    expect((await ask('signup', 'new@example.com')).status).toBe(403)
    vi.stubEnv('MAIL_PASSWORD', '')
    expect((await ask('forgot-password', 'new@example.com')).status).toBe(503)
    expect(send).not.toHaveBeenCalled()
  })
})
