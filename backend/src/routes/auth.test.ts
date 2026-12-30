import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import bcrypt from 'bcryptjs'
import cookieParser from 'cookie-parser'
import express from 'express'
import request from 'supertest'
import { db } from '@db/client'
import { sessions, users } from '@db/schema'
import errorHandler from '@middlewares/errorHandler'
import auth from './auth'

// The limiters count the calls of the whole file, and have their own tests
vi.mock('@middlewares/rateLimiters', () => {
  const pass = (req: unknown, res: unknown, next: () => void) => next()
  return { loginRateLimiter: pass, registerRateLimiter: pass }
})

const DAY = 24 * 60 * 60 * 1000
const app = express().use(express.json(), cookieParser()).use('/auth', auth).use(errorHandler)
const credentials = { email: 'test@example.com', password: 'correct-password-1' }

const register = async () => {
  const client = request.agent(app)
  const res = await client.post('/auth/register').send(credentials)
  return { client, res, cookie: res.headers['set-cookie'][0] }
}
const getUser = async (client: ReturnType<typeof request.agent>) =>
  (await client.get('/auth/me')).body.user

describe('auth routes', () => {
  beforeEach(() => {
    db.delete(users).run()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('opens a session on register, and only exposes the public fields of the user', async () => {
    const { client, res, cookie } = await register()

    expect(res.body).toEqual({ user: { id: expect.any(Number), email: credentials.email } })
    expect(cookie).toMatch(/HttpOnly/)
    expect(cookie).toMatch(/SameSite=Strict/)
    expect(await getUser(client)).toEqual(res.body.user)
  })

  it('stores neither the password nor the session token in clear', async () => {
    const { cookie } = await register()
    const token = /session=([^;]+)/.exec(cookie)![1]

    const stored = JSON.stringify([db.select().from(users).all(), db.select().from(sessions).all()])
    expect(stored).not.toContain(credentials.password)
    expect(stored).not.toContain(token)
  })

  it.each(['abc-12!', 'no-digit-here', 'nospecial123'])(
    'refuses to register with the password %s',
    async (password) => {
      const res = await request(app)
        .post('/auth/register')
        .send({ ...credentials, password })
      expect(res.status).toBe(400)
    },
  )

  it('still logs in an account whose password is older than the rules', async () => {
    const passwordHash = await bcrypt.hash('secret', 4)
    db.insert(users).values({ email: credentials.email, passwordHash, createdAt: new Date() }).run()
    const res = await request(app)
      .post('/auth/login')
      .send({ ...credentials, password: 'secret' })
    expect(res.status).toBe(200)
  })

  it('refuses an email already used, whatever its case', async () => {
    await register()
    const res = await request(app)
      .post('/auth/register')
      .send({ ...credentials, email: ' Test@Example.com ' })
    expect(res.status).toBe(409)
  })

  it('logs in, whatever the case of the email', async () => {
    await register()
    const client = request.agent(app)
    const res = await client.post('/auth/login').send({ ...credentials, email: 'TEST@example.com' })

    expect(res.status).toBe(200)
    expect(await getUser(client)).toEqual(res.body.user)
  })

  it('answers the same to an unknown email and to a wrong password', async () => {
    await register()
    const login = (body: object) => request(app).post('/auth/login').send(body)
    const wrongPassword = await login({ ...credentials, password: 'wrong' })
    const unknownEmail = await login({ ...credentials, email: 'nobody@example.com' })

    expect(wrongPassword.status).toBe(401)
    expect(wrongPassword.headers['set-cookie']).toBeUndefined()
    expect(unknownEmail.status).toBe(401)
    expect(unknownEmail.body).toEqual(wrongPassword.body)
  })

  it('sees a visitor or a made up session as a guest', async () => {
    const guest = await request(app).get('/auth/me')
    expect(guest.status).toBe(200)
    expect(guest.body).toEqual({ user: null })

    const forged = await request(app).get('/auth/me').set('Cookie', 'session=made-up')
    expect(forged.body).toEqual({ user: null })
  })

  it('closes the session on the server on logout, not only the cookie', async () => {
    const { client, cookie } = await register()
    expect((await client.post('/auth/logout')).status).toBe(204)

    const replayed = await request(app).get('/auth/me').set('Cookie', cookie)
    expect(replayed.body).toEqual({ user: null })
    expect((await client.post('/auth/logout')).status).toBe(204)
  })

  it('closes every session of the user on logout-all', async () => {
    const { client } = await register()
    const otherDevice = request.agent(app)
    await otherDevice.post('/auth/login').send(credentials)

    expect((await client.post('/auth/logout-all')).status).toBe(204)
    expect(await getUser(otherDevice)).toBeNull()
    expect((await request(app).post('/auth/logout-all')).status).toBe(401)
  })

  it('keeps a used session alive, and drops one left unused for 30 days', async () => {
    const { cookie } = await register()
    const getMe = () => request(app).get('/auth/me').set('Cookie', cookie)
    vi.useFakeTimers({ toFake: ['Date'] })

    vi.setSystemTime(Date.now() + 20 * DAY)
    const renewed = await getMe()
    expect(renewed.body.user).not.toBeNull()
    expect(renewed.headers['set-cookie']).toHaveLength(1)
    expect((await getMe()).headers['set-cookie']).toBeUndefined()

    vi.setSystemTime(Date.now() + 20 * DAY)
    expect((await getMe()).body.user).not.toBeNull()

    vi.setSystemTime(Date.now() + 31 * DAY)
    expect((await getMe()).body.user).toBeNull()
  })
})
