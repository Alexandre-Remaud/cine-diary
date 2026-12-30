import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import cookieParser from 'cookie-parser'
import express from 'express'
import request from 'supertest'
import { db } from '@db/client'
import { users } from '@db/schema'
import axios from 'axios'
import errorHandler from '@middlewares/errorHandler'
import { createClient } from '../test/session'

const get = vi.fn()
vi.stubEnv('TMDB_API_KEY', 'test-key')
vi.spyOn(axios, 'create').mockReturnValue({ get } as never)
const { default: watchlist } = await import('./watchlist')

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

  it('reads each title of the list on TMDB once, for the draw', async () => {
    get.mockImplementation(async (path: string) => ({
      data: path.startsWith('/movie')
        ? { runtime: 148, release_date: '2010-07-16', genres: [{ name: 'Action' }] }
        : {
            episode_run_time: [],
            last_episode_to_air: { runtime: 48 },
            first_air_date: '2999-01-01',
          },
    }))
    await client.put('/watchlist/movie/27205').send({ title: 'Inception' })
    vi.setSystemTime(NEXT_DAY)
    await client.put('/watchlist/tv/1396').send({ title: 'Breaking Bad' })

    await client.get('/watchlist/picks')
    const res = await client.get('/watchlist/picks')

    expect(get).toHaveBeenCalledTimes(2)
    expect(res.body).toMatchObject([
      { tmdbId: 1396, runtime: 48, genres: [], released: false },
      { tmdbId: 27205, runtime: 148, genres: ['Action'], released: true },
    ])
  })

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
