import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import bcrypt from 'bcryptjs'
import cookieParser from 'cookie-parser'
import express from 'express'
import request from 'supertest'
import { db } from '@db/client'
import { diaryEntries, sessions, showProgress, users, watchlistEntries } from '@db/schema'
import errorHandler from '@middlewares/errorHandler'
import { createInvitation } from '@services/invitationService'
import { createPasswordReset } from '@services/passwordResetService'
import auth from './auth'

// The limiters count the calls of the whole file, and have their own tests
vi.mock('@middlewares/rateLimiters', () => {
  const pass = (req: unknown, res: unknown, next: () => void) => next()
  return {
    loginRateLimiter: pass,
    registerRateLimiter: pass,
    mailRateLimiter: pass,
    passwordRateLimiter: pass,
  }
})

const DAY = 24 * 60 * 60 * 1000
const app = express().use(express.json(), cookieParser()).use('/auth', auth).use(errorHandler)
const credentials = { email: 'test@example.com', password: 'correct-password-1' }

const register = async () => {
  const client = request.agent(app)
  const res = await client
    .post('/auth/register')
    .send({ ...credentials, invitation: createInvitation() })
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
    vi.unstubAllEnvs()
  })

  it('opens a session on register, and only exposes the public fields of the user', async () => {
    const { client, res, cookie } = await register()

    expect(res.body).toEqual({
      user: { id: expect.any(Number), email: credentials.email, nickname: null, isAdmin: true },
    })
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
      .send({ ...credentials, email: ' Test@Example.com ', invitation: createInvitation() })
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
    expect(guest.body).toMatchObject({ user: null })

    const forged = await request(app).get('/auth/me').set('Cookie', 'session=made-up')
    expect(forged.body).toMatchObject({ user: null })
  })

  it('closes the session on the server on logout, not only the cookie', async () => {
    const { client, cookie } = await register()
    expect((await client.post('/auth/logout')).status).toBe(204)

    const replayed = await request(app).get('/auth/me').set('Cookie', cookie)
    expect(replayed.body).toMatchObject({ user: null })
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

  it('sets the nickname, and removes it when emptied', async () => {
    const { client } = await register()
    const setNickname = (nickname: string) => client.patch('/auth/me').send({ nickname })

    expect((await setNickname('  Alex ')).body.user).toMatchObject({ nickname: 'Alex' })
    expect(await getUser(client)).toMatchObject({ nickname: 'Alex' })
    expect((await setNickname('a'.repeat(31))).status).toBe(400)
    expect((await setNickname('  ')).body.user).toMatchObject({ nickname: null })
    expect((await request(app).patch('/auth/me').send({ nickname: 'Alex' })).status).toBe(401)
  })

  it('changes the password, and only keeps this device logged in', async () => {
    const { client, cookie } = await register()
    const otherDevice = request.agent(app)
    await otherDevice.post('/auth/login').send(credentials)
    const login = (password: string) =>
      request(app)
        .post('/auth/login')
        .send({ ...credentials, password })

    const body = { currentPassword: credentials.password, newPassword: 'another-password-2' }
    expect((await client.put('/auth/password').send(body)).status).toBe(204)

    expect(await getUser(client)).not.toBeNull()
    expect(await getUser(otherDevice)).toBeNull()
    const replayed = await request(app).get('/auth/me').set('Cookie', cookie)
    expect(replayed.body).toMatchObject({ user: null })
    expect((await login(credentials.password)).status).toBe(401)
    expect((await login('another-password-2')).status).toBe(200)
  })

  it('refuses to change the password without the current one, or for a weak one', async () => {
    const { client } = await register()
    const change = (currentPassword: string, newPassword: string) =>
      client.put('/auth/password').send({ currentPassword, newPassword })

    // Not a 401, which the front-end reads as the end of the session
    expect((await change('wrong', 'another-password-2')).status).toBe(400)
    expect((await change(credentials.password, 'no-digit-here')).status).toBe(400)
    expect((await request(app).post('/auth/login').send(credentials)).status).toBe(200)
  })

  describe('with a link to reset the password', () => {
    const reset = (token: string, password = 'another-password-2') =>
      request(app).post('/auth/reset-password').send({ token, password })
    const login = (password: string) =>
      request(app)
        .post('/auth/login')
        .send({ ...credentials, password })

    it('changes it once, logs in, and closes the sessions opened before', async () => {
      const { client, res } = await register()
      const token = createPasswordReset(' Test@Example.com ')!

      const done = await reset(token)
      expect(done.body).toEqual(res.body)
      expect(done.headers['set-cookie']).toHaveLength(1)
      expect(await getUser(client)).toBeNull()
      expect((await login(credentials.password)).status).toBe(401)
      expect((await login('another-password-2')).status).toBe(200)
      expect((await reset(token, 'yet-another-3')).status).toBe(400)
    })

    it('refuses a made up, replaced or old link', async () => {
      await register()
      expect((await reset('made-up')).status).toBe(400)
      const replaced = createPasswordReset(credentials.email)!
      const token = createPasswordReset(credentials.email)!
      expect((await reset(replaced)).status).toBe(400)

      vi.useFakeTimers({ now: Date.now() + DAY + 1000, toFake: ['Date'] })
      expect((await reset(token)).status).toBe(400)
      expect((await login(credentials.password)).status).toBe(200)
    })

    it('keeps the link after a password that is too weak', async () => {
      await register()
      const token = createPasswordReset(credentials.email)!
      expect((await reset(token, 'weak')).status).toBe(400)
      expect((await reset(token)).status).toBe(200)
    })

    it('makes no link for an unknown email', () => {
      expect(createPasswordReset('nobody@example.com')).toBeNull()
    })
  })

  it('deletes the account and all its data, only with the password', async () => {
    const { client, res } = await register()
    const other = db
      .insert(users)
      .values({ email: 'other@example.com', passwordHash: 'unused', createdAt: new Date() })
      .returning()
      .get()
    for (const userId of [res.body.user.id, other.id]) {
      const title = { userId, tmdbId: 1, title: 'Title' }
      db.insert(diaryEntries)
        .values({ ...title, mediaType: 'tv' })
        .run()
      db.insert(watchlistEntries)
        .values({ ...title, mediaType: 'tv', addedAt: new Date() })
        .run()
      db.insert(showProgress)
        .values({ ...title, seasonNumber: 1, updatedAt: new Date() })
        .run()
    }

    expect((await client.delete('/auth/me').send({ password: 'wrong' })).status).toBe(400)
    expect(await getUser(client)).not.toBeNull()

    const deleted = await client.delete('/auth/me').send({ password: credentials.password })
    expect(deleted.status).toBe(204)
    expect(await getUser(client)).toBeNull()
    expect(db.select().from(users).all()).toEqual([other])
    expect(db.select().from(sessions).all()).toEqual([])
    for (const table of [diaryEntries, watchlistEntries, showProgress]) {
      expect(db.select().from(table).all()).toMatchObject([{ userId: other.id }])
    }
    expect((await request(app).post('/auth/login').send(credentials)).status).toBe(401)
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

  describe('once deployed', () => {
    const post = (body: object) => request(app).post('/auth/register').send(body)
    const isOpen = async () => (await request(app).get('/auth/me')).body.registrationOpen

    beforeEach(() => {
      vi.stubEnv('NODE_ENV', 'production')
    })

    it('refuses to register without a valid invitation', async () => {
      expect(await isOpen()).toBe(false)
      expect((await post(credentials)).status).toBe(400)
      expect((await post({ ...credentials, invitation: 'made-up' })).status).toBe(400)
      expect(db.select().from(users).all()).toEqual([])
    })

    it('creates a single account by invitation', async () => {
      const invitation = createInvitation()
      expect((await post({ ...credentials, invitation })).status).toBe(200)
      const again = await post({ ...credentials, email: 'other@example.com', invitation })
      expect(again.status).toBe(400)
    })

    it('only lets the first account invite people', async () => {
      const owner = request.agent(app)
      await owner.post('/auth/register').send({ ...credentials, invitation: createInvitation() })
      const invited = await owner.post('/auth/invitations')
      expect(invited.status).toBe(201)

      const guest = request.agent(app)
      const { body } = await guest
        .post('/auth/register')
        .send({ ...credentials, email: 'other@example.com', ...invited.body })
      expect(body.user).toMatchObject({ isAdmin: false })
      expect((await guest.post('/auth/invitations')).status).toBe(403)
      expect((await request(app).post('/auth/invitations')).status).toBe(401)
    })

    it('keeps the invitation when the email is already used', async () => {
      await post({ ...credentials, invitation: createInvitation() })
      const invitation = createInvitation()
      expect((await post({ ...credentials, invitation })).status).toBe(409)
      const other = await post({ ...credentials, email: 'other@example.com', invitation })
      expect(other.status).toBe(200)
    })

    it('refuses an invitation after 7 days', async () => {
      const invitation = createInvitation()
      vi.useFakeTimers({ now: Date.now() + 7 * DAY + 1000, toFake: ['Date'] })
      expect((await post({ ...credentials, invitation })).status).toBe(400)
    })

    it('can only be opened to everyone when the emails can be checked', async () => {
      vi.stubEnv('REGISTRATION', 'open')
      expect(await isOpen()).toBe(false)
      vi.stubEnv('SMTP_HOST', 'smtp.example.com')
      vi.stubEnv('MAIL_ADDRESS', 'contact@example.com')
      vi.stubEnv('MAIL_PASSWORD', 'secret')
      expect(await isOpen()).toBe(true)
      expect((await post(credentials)).status).toBe(400)
    })
  })
})
