import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import axios from 'axios'
import cookieParser from 'cookie-parser'
import express from 'express'
import request from 'supertest'
import { db } from '@db/client'
import { users } from '@db/schema'
import errorHandler from '@middlewares/errorHandler'
import { createClient } from '../test/session'
import diary from './diary'

const episode = (episode_number: number, air_date: string | null) => ({
  episode_number,
  air_date,
  name: `Épisode ${episode_number}`,
})

const PAST = '2020-01-01'
const FUTURE = '2999-01-01'
const SHOW = { title: 'Breaking Bad', posterPath: '/bb.jpg' }

// Season 2 goes on with the numbers of season 1, and season 3 has no episode yet
const seasons: Record<number, object[]> = {
  0: [episode(1, PAST)],
  1: [episode(1, PAST), episode(2, PAST)],
  2: [episode(3, PAST), episode(4, FUTURE)],
}
const details = {
  id: 1396,
  poster_path: '/new.jpg',
  backdrop_path: '/back.jpg',
  seasons: [0, 1, 2, 3].map((season_number) => ({
    season_number,
    episode_count: seasons[season_number]?.length ?? 0,
  })),
}

describe('progress routes', async () => {
  vi.stubEnv('TMDB_API_KEY', 'test-key')
  const get = vi.fn()
  vi.spyOn(axios, 'create').mockReturnValue({ get } as never)
  const { default: progress } = await import('./progress')
  const app = express()
    .use(express.json(), cookieParser())
    .use('/progress', progress)
    .use('/diary', diary)
    .use(errorHandler)
  let client: ReturnType<typeof createClient>

  beforeEach(() => {
    db.delete(users).run()
    client = createClient(app, 'test@example.com')
    get.mockImplementation(async (path: string) => {
      const season = path.match(/^\/tv\/1396\/season\/(\d+)$/)
      if (season) return { data: { episodes: seasons[Number(season[1])] } }
      if (path === '/tv/1396') return { data: details }
      throw new Error('unexpected call')
    })
  })

  afterAll(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  const watch = (seasonNumber: number, episodeNumber: number | null, tmdbId = 1396) =>
    client.put(`/progress/${tmdbId}`).send({ ...SHOW, seasonNumber, episodeNumber })
  const getProgress = async () => (await client.get('/progress')).body

  it('requires a session', async () => {
    expect((await request(app).get('/progress')).status).toBe(401)
  })

  it.each([
    ['within a season', 1, 1, 'available', { seasonNumber: 1, episodeNumber: 2, airDate: PAST }],
    ['to the next season', 1, 2, 'available', { seasonNumber: 2, episodeNumber: 3 }],
    ['after a whole season', 1, null, 'available', { seasonNumber: 2, episodeNumber: 3 }],
    ['not out yet', 2, 3, 'waiting', { seasonNumber: 2, episodeNumber: 4, airDate: FUTURE }],
    ['nothing announced', 2, 4, 'finished', null],
  ])('finds the next episode: %s', async (_, seasonNumber, episodeNumber, status, next) => {
    const res = await watch(seasonNumber, episodeNumber)
    expect(res.body).toMatchObject({
      tmdbId: 1396,
      title: 'Breaking Bad',
      posterPath: '/new.jpg',
      backdropPath: '/back.jpg',
      status,
      next,
    })
    expect(await getProgress()).toEqual([res.body])
  })

  it('keeps one entry per show, the latest first, even when TMDB does not answer', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.useFakeTimers({ toFake: ['Date'], now: Date.now() })
    await watch(1, 1)
    vi.advanceTimersByTime(1000)
    await watch(1, 1, 7)
    vi.advanceTimersByTime(1000)
    await watch(1, 2)
    vi.useRealTimers()

    expect(await getProgress()).toMatchObject([
      { tmdbId: 1396, episodeNumber: 2, status: 'available' },
      { tmdbId: 7, title: 'Breaking Bad', status: 'unknown', next: null },
    ])
  })

  it.each([
    { seasonNumber: 0 },
    { episodeNumber: -1 },
    { episodeNumber: undefined },
    { title: '' },
  ])('refuses %o', async (input) => {
    const body = { ...SHOW, seasonNumber: 1, episodeNumber: 1, ...input }
    expect((await client.put('/progress/1396').send(body)).status).toBe(400)
  })

  it('removes only the show of the user', async () => {
    await watch(1, 1)
    await createClient(app, 'other@example.com').delete('/progress/1396')
    expect(await getProgress()).toHaveLength(1)
    expect((await client.delete('/progress/1396')).status).toBe(204)
    expect(await getProgress()).toEqual([])
  })

  it('keeps the episode of an abandoned show, without asking TMDB, until it is resumed', async () => {
    await watch(1, 1)
    get.mockClear()
    const { body } = await client.put('/progress/1396/abandoned')
    expect(body).toMatchObject({ seasonNumber: 1, episodeNumber: 1, status: 'abandoned' })
    expect(await getProgress()).toEqual([body])
    expect(get).not.toHaveBeenCalled()

    const resumed = await client.delete('/progress/1396/abandoned')
    expect(resumed.body).toMatchObject({ status: 'available', next: { episodeNumber: 2 } })
    await client.put('/progress/1396/abandoned')
    await watch(1, 2)
    expect(await getProgress()).toMatchObject([{ episodeNumber: 2, status: 'available' }])
  })

  it('only abandons the shows in progress of the user', async () => {
    await watch(1, 1)
    const other = createClient(app, 'other@example.com')
    expect((await other.put('/progress/1396/abandoned')).status).toBe(404)
    expect((await other.delete('/progress/1396/abandoned')).status).toBe(404)
    expect(await getProgress()).toMatchObject([{ status: 'available' }])
  })

  describe('with the diary', () => {
    it('lets an abandoned season be rated, and resumes with a later one', async () => {
      await watch(1, 1)
      await client.put('/progress/1396/abandoned')
      await client.put('/diary/tv/1396/season/1').send({ ...SHOW, rating: 3 })
      expect(await getProgress()).toMatchObject([{ episodeNumber: 1, status: 'abandoned' }])
      await client.put('/diary/tv/1396/season/2').send(SHOW)
      expect(await getProgress()).toMatchObject([{ seasonNumber: 2, status: 'finished' }])
    })

    it('moves on when a season is added, and never back', async () => {
      await client.put('/diary/tv/1396/season/2').send(SHOW)
      expect(await getProgress()).toMatchObject([{ seasonNumber: 2, episodeNumber: null }])
      await client.put('/diary/tv/1396/season/1').send(SHOW)
      await client.put('/diary/tv/1396/season/0').send(SHOW)
      expect(await getProgress()).toMatchObject([{ seasonNumber: 2, episodeNumber: null }])

      await client.delete('/progress/1396')
      await client.put('/diary/tv/1396/season/2').send({ ...SHOW, rating: 9 })
      expect(await getProgress()).toEqual([])
    })

    it('ends when the whole show is watched, until an episode is watched again', async () => {
      await watch(1, 1)
      await client.put('/diary/tv/1396').send(SHOW)
      expect(await getProgress()).toEqual([])
      await client.put('/diary/tv/1396/season/1').send(SHOW)
      expect(await getProgress()).toEqual([])
      await watch(1, 1)
      expect(await getProgress()).toHaveLength(1)
    })
  })
})
