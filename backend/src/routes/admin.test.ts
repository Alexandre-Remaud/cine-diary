import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { eq } from 'drizzle-orm'
import cookieParser from 'cookie-parser'
import express from 'express'
import request from 'supertest'
import { db } from '@db/client'
import { diaryEntries, showProgress, users, watchlistEntries } from '@db/schema'
import errorHandler from '@middlewares/errorHandler'
import { createClient } from '../test/session'
import admin from './admin'
import auth from './auth'

const app = express()
  .use(express.json(), cookieParser())
  .use('/admin', admin)
  .use('/auth', auth)
  .use(errorHandler)
const FIRST_DAY = new Date('2026-01-01T20:00:00.000Z')
const NEXT_DAY = new Date('2026-01-02T20:00:00.000Z')

describe('admin routes', () => {
  let owner: ReturnType<typeof createClient>
  let member: ReturnType<typeof createClient>

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: FIRST_DAY })
    db.delete(users).run()
    owner = createClient(app, 'admin@example.com')
    db.update(users).set({ isAdmin: true }).run()
    member = createClient(app, 'member@example.com')
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('only shows the accounts to the administrator', async () => {
    expect((await request(app).get('/admin/accounts')).status).toBe(401)
    const refused = await member.get('/admin/accounts')
    expect(refused.status).toBe(403)
    expect(JSON.stringify(refused.body)).not.toContain('admin@example.com')
    expect((await owner.get('/admin/accounts')).status).toBe(200)
  })

  it('counts what each account does, without its titles, comments nor password', async () => {
    const { id: userId } = db
      .select()
      .from(users)
      .where(eq(users.email, 'member@example.com'))
      .get()!
    const title = 'Un titre'
    const diary = { userId, title, comment: 'Un secret' }
    db.insert(diaryEntries)
      .values([
        { ...diary, mediaType: 'movie', tmdbId: 1, rating: 8 },
        { ...diary, mediaType: 'movie', tmdbId: 2 },
        { ...diary, mediaType: 'tv', tmdbId: 1, seasonNumber: 1, rating: 7 },
        { ...diary, mediaType: 'tv', tmdbId: 1, seasonNumber: 2, rating: 6 },
      ])
      .run()
    db.insert(watchlistEntries)
      .values([
        { userId, title, mediaType: 'movie', tmdbId: 3, addedAt: FIRST_DAY },
        { userId, title, mediaType: 'tv', tmdbId: 4, addedAt: FIRST_DAY },
      ])
      .run()
    const progress = { userId, title, seasonNumber: 1, updatedAt: FIRST_DAY }
    db.insert(showProgress)
      .values([
        { ...progress, tmdbId: 5 },
        { ...progress, tmdbId: 6, abandonedAt: FIRST_DAY },
      ])
      .run()

    const { body } = await owner.get('/admin/accounts')
    expect(body).toEqual([
      {
        id: expect.any(Number),
        email: 'admin@example.com',
        nickname: null,
        createdAt: FIRST_DAY.toISOString(),
        lastSeenAt: FIRST_DAY.toISOString(),
        movies: 0,
        shows: 0,
        inProgress: 0,
        toWatch: 0,
        ratings: 0,
      },
      {
        id: userId,
        email: 'member@example.com',
        nickname: null,
        createdAt: FIRST_DAY.toISOString(),
        lastSeenAt: null,
        movies: 2,
        shows: 1,
        inProgress: 1,
        toWatch: 2,
        ratings: 3,
      },
    ])
  })

  it('knows the last day each account was used', async () => {
    const seen = async () =>
      (await owner.get('/admin/accounts')).body.find(
        ({ email }: { email: string }) => email === 'member@example.com',
      ).lastSeenAt

    await member.get('/auth/me')
    expect(await seen()).toBe(FIRST_DAY.toISOString())
    vi.setSystemTime(FIRST_DAY.getTime() + 60_000)
    await member.get('/auth/me')
    expect(await seen()).toBe(FIRST_DAY.toISOString())
    vi.setSystemTime(NEXT_DAY)
    await member.get('/auth/me')
    expect(await seen()).toBe(NEXT_DAY.toISOString())
  })
})
