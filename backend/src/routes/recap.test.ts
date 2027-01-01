import { beforeEach, describe, expect, it, vi } from 'vitest'
import cookieParser from 'cookie-parser'
import express from 'express'
import request from 'supertest'
import axios from 'axios'
import { eq } from 'drizzle-orm'
import { db } from '@db/client'
import { diaryEntries, titleDetails, users } from '@db/schema'
import errorHandler from '@middlewares/errorHandler'
import { createClient } from '../test/session'

const get = vi.fn()
vi.stubEnv('TMDB_API_KEY', 'test-key')
vi.spyOn(axios, 'create').mockReturnValue({ get } as never)
const { default: recap } = await import('./recap')

const app = express().use(express.json(), cookieParser()).use('/recap', recap).use(errorHandler)

const EMAIL = 'test@example.com'
const DRAMA = { id: 18, name: 'Drame' }
const COMEDY = { id: 35, name: 'Comédie' }

const episode = (runtime: number | null, air_date = '2020-01-01') => ({ runtime, air_date })
const season = (number: number, air_date = '2020-01-01') => ({
  season_number: number,
  air_date,
  episode_count: 4,
})

const TITLES: Record<string, object> = {
  '/movie/1': { runtime: 120, genres: [DRAMA] },
  '/movie/2': { runtime: 90, genres: [DRAMA, COMEDY] },
  '/movie/3': { runtime: 0, genres: [] },
  '/tv/1': {
    genres: [DRAMA],
    seasons: [season(0), season(1), season(2), season(3, '2999-01-01')],
    // An episode without a length counts as the average, one not out yet does not count
    'season/1': { episodes: [episode(40), episode(60), episode(null), episode(50, '2999-01-01')] },
    'season/2': { episodes: [episode(50), episode(50)] },
    'season/3': { episodes: [episode(50, '2999-01-01')] },
  },
}

type NewEntry = typeof diaryEntries.$inferInsert

describe('recap routes', () => {
  let client: ReturnType<typeof createClient>
  let userId: number

  beforeEach(() => {
    db.delete(users).run()
    db.delete(titleDetails).run()
    client = createClient(app, EMAIL)
    userId = db.select().from(users).where(eq(users.email, EMAIL)).get()!.id
    get.mockReset().mockImplementation(async (path: string) => ({ data: TITLES[path] }))
  })

  const add = (tmdbId: number, last: string | null, more: Partial<NewEntry> = {}) => {
    const lastWatchedAt = last ? new Date(last) : null
    db.insert(diaryEntries)
      .values({
        userId,
        mediaType: 'movie',
        tmdbId,
        title: `Titre ${tmdbId}`,
        firstWatchedAt: lastWatchedAt,
        lastWatchedAt,
        ...more,
      })
      .run()
  }
  const addShow = (last: string, seasonNumber: number | null, more: Partial<NewEntry> = {}) =>
    add(1, last, { mediaType: 'tv', seasonNumber, ...more })
  const getRecap = async (year = 2026) => (await client.get(`/recap/${year}`)).body

  it('requires a session, and a real year', async () => {
    expect((await request(app).get('/recap/2026')).status).toBe(401)
    expect((await request(app).put('/recap/2026/share')).status).toBe(401)
    expect((await request(app).delete('/recap/2026/share')).status).toBe(401)
    expect((await client.get('/recap/abc')).status).toBe(400)
  })

  it('sums up the year, and only that one', async () => {
    add(1, '2026-03-10T20:00:00Z', { rating: 9, firstWatchedAt: new Date('2026-01-05') })
    add(2, '2026-03-12T20:00:00Z', { rating: 6, firstWatchedAt: new Date('2019-01-05') })
    add(3, '2025-06-01T20:00:00Z', { rating: 10 })
    add(4, null, { rating: 10 })

    expect(await getRecap()).toEqual({
      year: 2026,
      nickname: null,
      movies: 2,
      shows: 0,
      rewatched: 2,
      averageRating: 7.5,
      minutes: 120 * 2 + 90,
      unknownLengths: 0,
      months: [1, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      genres: [
        { name: 'Drame', count: 2 },
        { name: 'Comédie', count: 1 },
      ],
      bestMovies: [
        {
          mediaType: 'movie',
          tmdbId: 1,
          seasonNumber: null,
          title: 'Titre 1',
          posterPath: null,
          rating: 9,
        },
      ],
      bestShows: [],
      shareToken: null,
    })
  })

  it('is empty without any viewing', async () => {
    expect(await getRecap()).toMatchObject({ movies: 0, shows: 0, minutes: 0, averageRating: null })
    expect(get).not.toHaveBeenCalled()
  })

  it('follows the French calendar', async () => {
    add(1, '2025-12-31T23:30:00Z')
    add(2, '2026-12-31T23:30:00Z')
    expect(await getRecap()).toMatchObject({ movies: 1, minutes: 120 })
    expect((await getRecap()).months[0]).toBe(1)
  })

  it('counts the episodes already out of a season or of a whole show', async () => {
    addShow('2026-02-01T20:00:00Z', 1)
    expect(await getRecap()).toMatchObject({ shows: 1, minutes: 150 })

    db.delete(diaryEntries).run()
    addShow('2026-02-01T20:00:00Z', null)
    expect(await getRecap()).toMatchObject({ shows: 1, minutes: 250 })
  })

  it('leaves out of a whole show the seasons that have their own entry', async () => {
    addShow('2025-02-01T20:00:00Z', 1, { rating: 10 })
    addShow('2026-02-01T20:00:00Z', 2, { rating: 9 })
    addShow('2026-02-01T20:00:00Z', null, { rating: 8 })
    const { shows, minutes, bestShows, genres } = await getRecap()
    expect({ shows, minutes, genres }).toEqual({
      shows: 1,
      minutes: 100,
      genres: [{ name: 'Drame', count: 1 }],
    })
    expect(bestShows).toMatchObject([{ seasonNumber: 2, rating: 9 }])
  })

  it('tells how many lengths are unknown, and survives a failure of TMDB', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    add(1, '2026-02-01T20:00:00Z')
    add(3, '2026-02-01T20:00:00Z')
    add(5, '2026-02-01T20:00:00Z')
    get.mockImplementation(async (path: string) => {
      if (path === '/movie/5') throw new Error('timeout')
      return { data: TITLES[path] }
    })
    expect(await getRecap()).toMatchObject({ movies: 3, minutes: 120, unknownLengths: 2 })
  })

  it('reads each title once, then again for a show watched since', async () => {
    add(1, '2026-02-01T20:00:00Z')
    addShow('2026-02-01T20:00:00Z', 1)
    await getRecap()
    await getRecap()
    expect(get).toHaveBeenCalledTimes(2)

    db.update(titleDetails)
      .set({ detailsAt: new Date('2026-01-01') })
      .run()
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-02-02') })
    await getRecap()
    vi.useRealTimers()
    expect(get).toHaveBeenCalledTimes(3)
    expect(get.mock.lastCall![0]).toBe('/tv/1')
  })

  describe('sharing', () => {
    const openShared = (token: string) => request(app).get(`/recap/shared/${token}`)
    const share = async (year = 2026): Promise<string> =>
      (await client.put(`/recap/${year}/share`)).body.shareToken

    it('opens the year to guests, without the email nor the comments', async () => {
      add(1, '2026-02-01T20:00:00Z', { rating: 9, comment: 'Secret' })
      add(2, '2025-02-01T20:00:00Z', { rating: 9 })
      const token = await share()

      const res = await openShared(token)
      expect(res.status).toBe(200)
      expect(res.body).toMatchObject({ year: 2026, movies: 1, nickname: null })
      expect(res.body).not.toHaveProperty('shareToken')
      expect(res.text).not.toContain(EMAIL)
      expect(res.text).not.toContain('Secret')

      db.update(users).set({ nickname: 'Alex' }).run()
      expect((await openShared(token)).body.nickname).toBe('Alex')
    })

    it('keeps the same link until the sharing stops, then never opens it again', async () => {
      const token = await share()
      expect(await share()).toBe(token)
      expect(await share(2025)).not.toBe(token)
      expect((await getRecap()).shareToken).toBe(token)

      expect((await client.delete('/recap/2026/share')).status).toBe(204)
      expect((await getRecap()).shareToken).toBeNull()
      expect((await openShared(token)).status).toBe(404)
      expect(await share()).not.toBe(token)
      expect((await openShared(token)).status).toBe(404)
    })

    it('only stops the sharing of the user who asks', async () => {
      const token = await share()
      await createClient(app, 'other@example.com').delete('/recap/2026/share')
      expect((await openShared(token)).status).toBe(200)
    })

    it('ends with the account', async () => {
      const token = await share()
      db.delete(users).where(eq(users.id, userId)).run()
      expect((await openShared(token)).status).toBe(404)
    })
  })
})
