import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import cookieParser from 'cookie-parser'
import express from 'express'
import request from 'supertest'
import { db } from '@db/client'
import { users } from '@db/schema'
import errorHandler from '@middlewares/errorHandler'
import { createClient } from '../test/session'
import watchlist from './watchlist'

const app = express()
  .use(express.json(), cookieParser())
  .use('/watchlist', watchlist)
  .use(errorHandler)

const FIRST_DAY = new Date('2026-01-01T20:00:00.000Z')
const NEXT_DAY = new Date('2026-01-02T20:00:00.000Z')

describe('watchlist routes', () => {
  let client: ReturnType<typeof createClient>

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: FIRST_DAY })
    db.delete(users).run()
    client = createClient(app, 'test@example.com')
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const getWatchlist = async () => (await client.get('/watchlist')).body

  it('requires a session', async () => {
    expect((await request(app).get('/watchlist')).status).toBe(401)
  })

  it('adds a title, and keeps its date when it is added again', async () => {
    await client.put('/watchlist/tv/1396').send({ title: 'Breaking Bad', addedAt: '2000-01-01' })
    vi.setSystemTime(NEXT_DAY)
    const res = await client
      .put('/watchlist/tv/1396')
      .send({ title: 'Breaking Bad', posterPath: '/abc.jpg' })

    expect(res.body).toEqual({
      mediaType: 'tv',
      tmdbId: 1396,
      title: 'Breaking Bad',
      posterPath: '/abc.jpg',
      addedAt: FIRST_DAY.toISOString(),
    })
    expect(await getWatchlist()).toEqual([res.body])
  })

  it('lists the last added title first', async () => {
    await client.put('/watchlist/tv/1396').send({ title: 'Breaking Bad' })
    vi.setSystemTime(NEXT_DAY)
    await client.put('/watchlist/movie/550').send({ title: 'Fight Club' })

    const titles = (await getWatchlist()).map((entry: { title: string }) => entry.title)
    expect(titles).toEqual(['Fight Club', 'Breaking Bad'])
  })

  it.each([
    ['/watchlist/movie/550', {}],
    ['/watchlist/movie/550', { title: 'Fight Club', posterPath: '//evil.example/a.jpg' }],
    ['/watchlist/person/550', { title: 'Brad Pitt' }],
    ['/watchlist/movie/abc', { title: 'Fight Club' }],
  ])('refuses invalid input: PUT %s %o', async (path, body) => {
    expect((await client.put(path).send(body)).status).toBe(400)
    expect(await getWatchlist()).toEqual([])
  })

  it('only removes the titles of the current user', async () => {
    const other = createClient(app, 'other@example.com')
    await client.put('/watchlist/movie/550').send({ title: 'Fight Club' })

    expect((await other.delete('/watchlist/movie/550')).status).toBe(204)
    expect(await getWatchlist()).toHaveLength(1)
    expect((await client.delete('/watchlist/movie/550')).status).toBe(204)
    expect(await getWatchlist()).toEqual([])
  })
})
