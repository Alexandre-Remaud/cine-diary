import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import axios from 'axios'
import request from 'supertest'
import { db } from '@db/client'
import { users } from '@db/schema'
import { createClient } from '../test/session'

const get = vi.fn()
vi.stubEnv('TMDB_API_KEY', 'test-key')
vi.spyOn(axios, 'create').mockReturnValue({ get } as never)
const { createApp } = await import('../app')
const app = createApp()

const DAY = '2024-05-01T12:00:00.000Z'
const LATER = '2024-06-01T12:00:00.000Z'
const movie = {
  mediaType: 'movie',
  tmdbId: 550,
  seasonNumber: null,
  title: 'Fight Club',
  posterPath: '/fc.jpg',
  firstWatchedAt: DAY,
  lastWatchedAt: LATER,
  rating: 9,
  comment: 'Vu deux fois',
}
const show = {
  tmdbId: 1396,
  title: 'Breaking Bad',
  posterPath: null,
  seasonNumber: 2,
  episodeNumber: 3,
  updatedAt: DAY,
  abandoned: false,
}
const wholeShow = { ...movie, mediaType: 'tv', tmdbId: 1396, title: 'Breaking Bad' }
const listed = {
  mediaType: 'movie',
  tmdbId: 27205,
  title: 'Inception',
  posterPath: null,
  addedAt: DAY,
}

describe('import routes', () => {
  let client: ReturnType<typeof createClient>

  beforeEach(() => {
    db.delete(users).run()
    client = createClient(app, 'test@example.com')
    get.mockReset()
  })

  afterAll(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  const send = (batch: object) =>
    client.post('/api/import').send({ progress: [], diary: [], watchlist: [], ...batch })
  const read = async (path: string) => (await client.get(`/api/${path}`)).body

  it('requires a session', async () => {
    expect((await request(app).post('/api/import').send({})).status).toBe(401)
    expect((await request(app).post('/api/import/match').send({})).status).toBe(401)
  })

  it('adds the titles with their dates', async () => {
    const res = await send({ progress: [show], diary: [movie], watchlist: [listed] })
    expect(res.body).toEqual({ progress: 1, diary: 1, watchlist: 1, kept: 0 })
    expect(await read('diary')).toEqual([movie])
    expect(await read('watchlist')).toEqual([listed])
    get.mockRejectedValue(new Error('offline'))
    expect(await read('progress')).toMatchObject([{ tmdbId: 1396, seasonNumber: 2 }])
  })

  it('leaves what is already there as it was, and can run twice', async () => {
    await client.put('/api/diary/movie/550').send({ title: 'Fight Club', rating: 4 })
    const before = await read('diary')
    const batch = { diary: [movie], watchlist: [listed, { ...listed, tmdbId: 550 }] }
    expect((await send(batch)).body).toEqual({ progress: 0, diary: 0, watchlist: 1, kept: 2 })
    expect((await send(batch)).body).toEqual({ progress: 0, diary: 0, watchlist: 0, kept: 3 })
    expect(await read('diary')).toEqual(before)
  })

  it('takes a watched title out of the list, unless it is a single season', async () => {
    await send({ watchlist: [{ ...listed, mediaType: 'tv', tmdbId: 1396 }] })
    await send({ diary: [{ ...wholeShow, seasonNumber: 1 }] })
    expect(await read('watchlist')).toHaveLength(1)
    await send({ diary: [wholeShow] })
    expect(await read('watchlist')).toEqual([])
  })

  it('keeps the end of a finished show, but not for one that was already in the diary', async () => {
    expect((await send({ progress: [show], diary: [wholeShow] })).body.progress).toBe(1)
    const other = { ...wholeShow, tmdbId: 2 }
    await send({ diary: [other] })
    expect((await send({ progress: [{ ...show, tmdbId: 2 }] })).body).toMatchObject({
      progress: 0,
      kept: 1,
    })
  })

  it('brings a show given up as abandoned, without asking TMDB about it', async () => {
    await send({ progress: [{ ...show, abandoned: true }] })
    expect(await read('progress')).toMatchObject([{ status: 'abandoned', episodeNumber: 3 }])
    expect(get).not.toHaveBeenCalled()
  })

  it('accepts a hundred long comments, and refuses invalid entries', async () => {
    const comment = 'é'.repeat(2000)
    const diary = Array.from({ length: 100 }, (_, i) => ({ ...movie, tmdbId: i + 1, comment }))
    expect((await send({ diary })).body.diary).toBe(100)
    expect((await send({ diary: [...diary, movie] })).status).toBe(400)
    expect((await send({ diary: [{ ...movie, seasonNumber: 1 }] })).status).toBe(400)
    expect((await send({ diary: [{ ...movie, rating: 11 }] })).status).toBe(400)
    const future = '2999-01-01T12:00:00.000Z'
    expect((await send({ diary: [{ ...movie, lastWatchedAt: future }] })).status).toBe(400)
    expect((await send({ watchlist: [{ ...listed, addedAt: null }] })).status).toBe(400)
  })

  describe('match', () => {
    const query = { mediaType: 'movie', tmdbId: null, title: 'Seven Samurai', year: 1954 }
    const samurai = {
      id: 346,
      title: 'Seven Samurai',
      original_title: '七人の侍',
      release_date: '1954-04-26',
    }
    const french = { id: 346, title: 'Les Sept Samouraïs', poster_path: '/7.jpg' }

    const match = async (...titles: object[]) =>
      await client.post('/api/import/match').send({ titles })
    // Answers by path, and by year for the searches. 404 for the rest.
    const answer = (answers: Record<string, unknown>) =>
      get.mockImplementation(async (path: string, { params }) => {
        const year = params.year ?? params.first_air_date_year
        const key = year ? `${path}?${year}` : path
        if (key in answers) return { data: answers[key] }
        if (path.startsWith('/search/')) return { data: { results: [] } }
        throw Object.assign(new Error(), { isAxiosError: true, response: { status: 404 } })
      })

    it('finds an English title, and gives the French one', async () => {
      const remake = { ...samurai, id: 1, title: 'The Seven Samurai' }
      answer({ '/search/movie?1954': { results: [remake, samurai] }, '/movie/346': french })
      expect((await match(query)).body).toEqual([
        {
          mediaType: 'movie',
          tmdbId: 346,
          title: 'Les Sept Samouraïs',
          posterPath: '/7.jpg',
          seasons: [],
        },
      ])
      expect(get.mock.calls[0]![1].params).toMatchObject({ language: 'en-US' })
    })

    it('accepts the year next to it, but no other', async () => {
      answer({ '/search/movie': { results: [samurai] }, '/movie/346': french })
      const res = await match({ ...query, year: 1955 }, { ...query, year: 1990 })
      expect(res.body).toMatchObject([{ tmdbId: 346 }, null])
    })

    it('does not guess between several titles', async () => {
      const results = [1, 2].map((id) => ({ ...samurai, id, title: 'Other', original_title: 'O' }))
      answer({ '/search/movie?1954': { results } })
      expect((await match(query)).body).toEqual([null])
    })

    it('finds the mini-series that Letterboxd lists as movies', async () => {
      const series = { id: 87108, name: 'Chernobyl', original_name: 'Chernobyl' }
      const season = {
        season_number: 1,
        episode_count: 5,
        air_date: '2019-05-06',
        poster_path: null,
      }
      answer({
        '/search/tv?2019': { results: [{ ...series, first_air_date: '2019-05-06' }] },
        '/tv/87108': { ...series, poster_path: null, seasons: [season] },
      })
      const res = await match({ ...query, title: 'Chernobyl', year: 2019 })
      expect(res.body).toMatchObject([
        { mediaType: 'tv', seasons: [{ seasonNumber: 1, episodeCount: 5, aired: true }] },
      ])
    })

    it('uses the id of the export, or the title when TMDB has removed it', async () => {
      answer({ '/search/movie?1954': { results: [samurai] }, '/movie/346': french })
      const res = await match({ ...query, tmdbId: 346 }, { ...query, tmdbId: 9 })
      expect(res.body).toMatchObject([{ tmdbId: 346 }, { tmdbId: 346 }])
    })

    it('fails when TMDB does not answer, instead of losing titles', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {})
      get.mockRejectedValue(new Error('offline'))
      expect((await match({ ...query, tmdbId: 346 }, query)).status).toBe(502)
    })

    it('asks TMDB for a few titles at a time', async () => {
      let current = 0
      let most = 0
      get.mockImplementation(async () => {
        most = Math.max(most, ++current)
        await new Promise((resolve) => setTimeout(resolve, 1))
        current--
        return { data: french }
      })
      const titles = Array.from({ length: 20 }, () => ({ ...query, tmdbId: 346 }))
      expect((await match(...titles)).body).toHaveLength(20)
      expect(most).toBe(4)
      expect((await match(...titles, query)).status).toBe(400)
    })
  })
})
