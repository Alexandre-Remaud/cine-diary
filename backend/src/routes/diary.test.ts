import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import cookieParser from 'cookie-parser'
import express from 'express'
import request from 'supertest'
import { db } from '@db/client'
import { users } from '@db/schema'
import errorHandler from '@middlewares/errorHandler'
import { createClient } from '../test/session'

// The watchlist routes also read TMDB, which needs a key
vi.stubEnv('TMDB_API_KEY', 'test-key')
const { default: diary } = await import('./diary')
const { default: watchlist } = await import('./watchlist')

const app = express()
  .use(express.json(), cookieParser())
  .use('/diary', diary)
  .use('/watchlist', watchlist)
  .use(errorHandler)

const FIRST_DAY = new Date('2026-01-01T20:00:00.000Z')
const NEXT_DAY = new Date('2026-01-02T20:00:00.000Z')

describe('diary routes', () => {
  let client: ReturnType<typeof createClient>

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: FIRST_DAY })
    db.delete(users).run()
    client = createClient(app, 'test@example.com')
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const getDiary = async () => (await client.get('/diary')).body

  it('requires a session', async () => {
    const res = await request(app).get('/diary')
    expect(res.status).toBe(401)
  })

  it('marks a title as watched now, without rating nor comment', async () => {
    const res = await client
      .put('/diary/movie/550')
      .send({ title: 'Fight Club', posterPath: '/abc.jpg' })

    expect(res.status).toBe(200)
    expect(res.body).toEqual({
      mediaType: 'movie',
      tmdbId: 550,
      seasonNumber: null,
      title: 'Fight Club',
      posterPath: '/abc.jpg',
      firstWatchedAt: FIRST_DAY.toISOString(),
      lastWatchedAt: FIRST_DAY.toISOString(),
      rating: null,
      comment: null,
    })
    expect(await getDiary()).toEqual([res.body])
  })

  it('ignores the dates sent with a rating, and keeps them on update', async () => {
    await client.put('/diary/tv/1396').send({ title: 'Breaking Bad' })
    vi.setSystemTime(NEXT_DAY)
    await client.put('/diary/tv/1396').send({
      title: 'Breaking Bad',
      rating: 9,
      comment: '  Superbe  ',
      firstWatchedAt: '2000-01-01',
      lastWatchedAt: '2000-01-01',
    })

    expect(await getDiary()).toEqual([
      expect.objectContaining({
        rating: 9,
        comment: 'Superbe',
        firstWatchedAt: FIRST_DAY.toISOString(),
        lastWatchedAt: FIRST_DAY.toISOString(),
      }),
    ])
  })

  it('keeps the rating and the comment when they are left out, and clears them when null', async () => {
    const title = 'Fight Club'
    await client.put('/diary/movie/550').send({ title, rating: 9, comment: 'Superbe' })
    const res = await client.put('/diary/movie/550').send({ title })
    expect(res.body).toMatchObject({ rating: 9, comment: 'Superbe' })

    const cleared = await client.put('/diary/movie/550').send({ title, rating: null, comment: '' })
    expect(cleared.body).toMatchObject({ rating: null, comment: null })
  })

  it('keeps a show and each of its seasons apart, special episodes included', async () => {
    await client.put('/diary/tv/1396').send({ title: 'Breaking Bad', rating: 9 })
    await client.put('/diary/tv/1396/season/0').send({ title: 'Breaking Bad', rating: 5 })
    await client.put('/diary/tv/1396/season/2').send({ title: 'Breaking Bad', rating: 7 })
    await client.put('/diary/tv/1396/season/2').send({ title: 'Breaking Bad', rating: 8 })

    const ratings = (await getDiary()).map((entry: { seasonNumber: number; rating: number }) => [
      entry.seasonNumber,
      entry.rating,
    ])
    expect(ratings).toHaveLength(3)
    expect(ratings).toEqual(
      expect.arrayContaining([
        [null, 9],
        [0, 5],
        [2, 8],
      ]),
    )
  })

  it('only moves the last viewing on a rewatch, which brings the title back on top', async () => {
    await client.put('/diary/tv/1396/season/2').send({ title: 'Breaking Bad' })
    vi.setSystemTime(FIRST_DAY.getTime() + 1000)
    await client.put('/diary/movie/550').send({ title: 'Fight Club' })
    vi.setSystemTime(NEXT_DAY)
    const res = await client.post('/diary/tv/1396/season/2/rewatch')

    expect(res.body).toMatchObject({
      firstWatchedAt: FIRST_DAY.toISOString(),
      lastWatchedAt: NEXT_DAY.toISOString(),
    })
    const titles = (await getDiary()).map((entry: { title: string }) => entry.title)
    expect(titles).toEqual(['Breaking Bad', 'Fight Club'])
  })

  describe('PUT /dates', () => {
    const DAY_BEFORE = '2025-12-31T12:00:00.000Z'

    it('changes the dates, which moves the title in the diary', async () => {
      await client.put('/diary/movie/550').send({ title: 'Fight Club', rating: 9 })
      vi.setSystemTime(NEXT_DAY)
      await client.put('/diary/tv/1396/season/2').send({ title: 'Breaking Bad' })
      const dates = { firstWatchedAt: DAY_BEFORE, lastWatchedAt: DAY_BEFORE }
      const res = await client.put('/diary/tv/1396/season/2/dates').send(dates)

      expect(res.status).toBe(200)
      expect(res.body).toMatchObject({ seasonNumber: 2, ...dates })
      const titles = (await getDiary()).map((entry: { title: string }) => entry.title)
      expect(titles).toEqual(['Fight Club', 'Breaking Bad'])
    })

    it('accepts unknown dates, listed last, which a rewatch only half fills', async () => {
      await client.put('/diary/movie/550').send({ title: 'Fight Club' })
      await client.put('/diary/movie/550/dates').send({ firstWatchedAt: null, lastWatchedAt: null })
      await client.put('/diary/tv/1396').send({ title: 'Breaking Bad' })

      expect(await getDiary()).toEqual([
        expect.objectContaining({ title: 'Breaking Bad' }),
        expect.objectContaining({ firstWatchedAt: null, lastWatchedAt: null }),
      ])
      expect((await client.post('/diary/movie/550/rewatch')).body).toMatchObject({
        firstWatchedAt: null,
        lastWatchedAt: FIRST_DAY.toISOString(),
      })
    })

    it.each([
      [{ firstWatchedAt: DAY_BEFORE, lastWatchedAt: null }],
      [{ firstWatchedAt: FIRST_DAY.toISOString(), lastWatchedAt: DAY_BEFORE }],
      [{ firstWatchedAt: null, lastWatchedAt: NEXT_DAY.toISOString() }],
      [{ firstWatchedAt: null, lastWatchedAt: '0202-01-01T12:00:00.000Z' }],
      [{ firstWatchedAt: null, lastWatchedAt: 'hier' }],
      [{ lastWatchedAt: DAY_BEFORE }],
    ])('refuses %o', async (dates) => {
      await client.put('/diary/movie/550').send({ title: 'Fight Club' })
      expect((await client.put('/diary/movie/550/dates').send(dates)).status).toBe(400)
      expect(await getDiary()).toEqual([
        expect.objectContaining({ lastWatchedAt: FIRST_DAY.toISOString() }),
      ])
    })

    it('needs an entry of the same user', async () => {
      await createClient(app, 'other@example.com')
        .put('/diary/movie/550')
        .send({ title: 'Fight Club' })
      const dates = { firstWatchedAt: null, lastWatchedAt: null }
      expect((await client.put('/diary/movie/550/dates').send(dates)).status).toBe(404)
    })
  })

  it('cannot rewatch what is not in the diary', async () => {
    await client.put('/diary/tv/1396').send({ title: 'Breaking Bad' })
    expect((await client.post('/diary/tv/1396/season/2/rewatch')).status).toBe(404)
  })

  it.each([
    ['/diary/movie/550', { title: 'Fight Club', rating: 11 }],
    ['/diary/movie/550', { title: 'Fight Club', rating: 0 }],
    ['/diary/movie/550', { title: 'Fight Club', rating: 7.5 }],
    ['/diary/movie/550', { title: 'Fight Club', comment: 'a'.repeat(2001) }],
    ['/diary/movie/550', { title: 'Fight Club', posterPath: '//evil.example/a.jpg' }],
    ['/diary/movie/550', { rating: 5 }],
    ['/diary/person/550', { title: 'Brad Pitt' }],
    ['/diary/movie/abc', { title: 'Fight Club' }],
    ['/diary/movie/550/season/1', { title: 'Fight Club' }],
    ['/diary/tv/1396/season/-1', { title: 'Breaking Bad' }],
  ])('refuses invalid input: PUT %s %o', async (path, body) => {
    const res = await client.put(path).send(body)
    expect(res.status).toBe(400)
    expect(await getDiary()).toEqual([])
  })

  it('takes a watched title out of the watchlist, but not a show for a single season', async () => {
    await client.put('/watchlist/tv/1396').send({ title: 'Breaking Bad' })

    await client.put('/diary/tv/1396/season/1').send({ title: 'Breaking Bad' })
    expect((await client.get('/watchlist')).body).toHaveLength(1)

    await client.put('/diary/tv/1396').send({ title: 'Breaking Bad' })
    expect((await client.get('/watchlist')).body).toEqual([])
  })

  it('deletes an entry, and only that one', async () => {
    await client.put('/diary/tv/1396').send({ title: 'Breaking Bad' })
    await client.put('/diary/tv/1396/season/1').send({ title: 'Breaking Bad' })

    expect((await client.delete('/diary/tv/1396')).status).toBe(204)
    expect(await getDiary()).toEqual([expect.objectContaining({ seasonNumber: 1 })])
    expect((await client.delete('/diary/tv/1396')).status).toBe(404)
  })

  it('keeps the diary of each user apart', async () => {
    const other = createClient(app, 'other@example.com')
    await client.put('/diary/movie/550').send({ title: 'Fight Club', rating: 9 })

    expect((await other.get('/diary')).body).toEqual([])
    expect((await other.post('/diary/movie/550/rewatch')).status).toBe(404)
    expect((await other.delete('/diary/movie/550')).status).toBe(404)
    await other.put('/diary/movie/550').send({ title: 'Fight Club', rating: 2 })

    expect(await getDiary()).toEqual([expect.objectContaining({ rating: 9 })])
  })
})
