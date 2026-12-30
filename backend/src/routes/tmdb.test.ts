import { inspect } from 'node:util'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import cookieParser from 'cookie-parser'
import express from 'express'
import request from 'supertest'
import errorHandler from '@middlewares/errorHandler'
import { createClient } from '../test/session'

const get = vi.fn()

describe('tmdb routes', async () => {
  vi.stubEnv('TMDB_API_KEY', 'test-key')
  vi.spyOn(axios, 'create').mockReturnValue({ get } as never)
  const { default: tmdb } = await import('./tmdb')
  const app = express().use(cookieParser()).use('/tmdb', tmdb).use(errorHandler)
  const client = createClient(app, 'test@example.com')
  const search = (params: object) => client.get('/tmdb/search').query(params)

  beforeEach(() => {
    get.mockReset()
    get.mockResolvedValue({ data: { results: [], page: 1, total_pages: 1 } })
  })

  afterAll(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it.each([
    '/movie/trending',
    '/search?query=alien',
    '/tv/1396',
    '/tv/1396/season/1',
    '/person/287',
    '/discover/movie?genre=10749',
  ])('refuses guests, without calling TMDB: %s', async (path) => {
    expect((await request(app).get(`/tmdb${path}`)).status).toBe(401)
    expect(get).not.toHaveBeenCalled()
  })

  it('searches movies and shows together, without the people', async () => {
    const movie = { id: 1, media_type: 'movie', title: 'Alien' }
    const show = { id: 2, media_type: 'tv', name: 'Alien: Earth' }
    const person = { id: 3, media_type: 'person', name: 'Alien Smith' }
    get.mockResolvedValue({ data: { results: [movie, person, show], page: 2, total_pages: 900 } })

    const res = await search({ query: '  alien ', page: 2 })

    expect(get).toHaveBeenCalledWith('/search/multi', { params: { query: 'alien', page: 2 } })
    expect(res.body).toEqual({ results: [movie, show], page: 2, totalPages: 500 })
  })

  it.each(['movie', 'tv'])('can search only one type: %s', async (type) => {
    await search({ query: 'alien', type })
    expect(get).toHaveBeenCalledWith(`/search/${type}`, { params: { query: 'alien', page: 1 } })
  })

  it.each([
    {},
    { query: '   ' },
    { query: 'a'.repeat(201) },
    { query: 'alien', type: 'person' },
    { query: 'alien', page: 0 },
    { query: 'alien', page: 501 },
  ])('refuses invalid input: %o', async (params) => {
    expect((await search(params)).status).toBe(400)
    expect(get).not.toHaveBeenCalled()
  })

  const discover = (type: string, params: object) =>
    client.get(`/tmdb/discover/${type}`).query(params)

  it('lists the titles of a genre, the most popular first', async () => {
    const movie = { id: 1, title: 'Titanic' }
    get.mockResolvedValue({ data: { results: [movie], page: 2, total_pages: 900 } })

    const res = await discover('movie', { genre: 10749, page: 2 })

    expect(get).toHaveBeenCalledWith('/discover/movie', {
      params: { with_genres: 10749, sort_by: 'popularity.desc', page: 2 },
    })
    expect(res.body).toEqual({ results: [movie], page: 2, totalPages: 500 })
  })

  it('ranks by rating only the titles with enough votes', async () => {
    await discover('movie', { genre: 878, sort: 'top' })
    expect(get).toHaveBeenCalledWith('/discover/movie', {
      params: {
        with_genres: 878,
        sort_by: 'vote_average.desc',
        'vote_count.gte': 200,
        page: 1,
      },
    })
  })

  it('finds the romantic shows by their keyword, as TMDB has no such genre for them', async () => {
    await discover('tv', { genre: 10749 })
    expect(get).toHaveBeenCalledWith('/discover/tv', {
      params: { with_keywords: 9840, sort_by: 'popularity.desc', page: 1 },
    })
  })

  it.each([
    ['person', { genre: 18 }],
    ['movie', {}],
    ['movie', { genre: 'drama' }],
    ['movie', { genre: 18, sort: 'date' }],
    ['movie', { genre: 18, page: 501 }],
  ])('refuses an invalid genre list: %s %o', async (type, params) => {
    expect((await discover(type, params)).status).toBe(400)
    expect(get).not.toHaveBeenCalled()
  })

  it('lists as upcoming only the movies released after today', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-31T12:00:00Z') })
    await client.get('/tmdb/movie/upcoming')
    vi.useRealTimers()

    expect(get).toHaveBeenCalledWith('/discover/movie', {
      params: { 'primary_release_date.gte': '2027-01-01', sort_by: 'popularity.desc' },
    })
  })

  it('keeps only the countries of the chosen origins, each of them once', async () => {
    await discover('movie', { genre: 878, origin: 'anglophone,europe' })
    const countries = get.mock.calls[0]![1].params.with_origin_country.split('|')

    expect(countries).toEqual(expect.arrayContaining(['US', 'GB', 'FR']))
    expect(new Set(countries).size).toBe(countries.length)
    for (const country of ['TR', 'CN', 'JP']) expect(countries).not.toContain(country)
  })

  it.each([
    ['movie/trending', 'movie'],
    ['movie/top-rated', 'movie'],
    ['movie/upcoming', 'movie'],
    ['movie/now-playing', 'movie'],
    ['tv/popular', 'tv'],
    ['tv/top-rated', 'tv'],
    ['tv/airing-today', 'tv'],
    ['tv/on-the-air', 'tv'],
  ])('filters a ready-made list by origin, in a single request: %s', async (path, type) => {
    await client.get(`/tmdb/${path}`).query({ origin: 'asia' })
    expect(get).toHaveBeenCalledExactlyOnceWith(`/discover/${type}`, {
      params: expect.objectContaining({ with_origin_country: expect.stringContaining('JP|KR') }),
    })
  })

  it('refuses an unknown origin', async () => {
    expect((await client.get('/tmdb/movie/trending?origin=mars')).status).toBe(400)
    expect((await discover('movie', { genre: 18, origin: 'europe,mars' })).status).toBe(400)
    expect(get).not.toHaveBeenCalled()
  })

  const refuse = (status: number) => {
    const config = { params: { api_key: 'test-key' } } as InternalAxiosRequestConfig
    const response = { status, statusText: '', headers: {}, config, data: {} }
    get.mockRejectedValueOnce(new AxiosError('Request failed', undefined, config, null, response))
  }

  it('answers 404 for a title unknown to TMDB', async () => {
    refuse(404)
    const res = await client.get('/tmdb/movie/404')
    expect(res.status).toBe(404)
    expect(res.body.message).toBe('Titre introuvable')
  })

  it('answers 502 when TMDB fails, without logging the API key', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    refuse(401)
    const res = await client.get('/tmdb/movie/502')

    expect(res.status).toBe(502)
    expect(log).toHaveBeenCalled()
    expect(inspect(log.mock.calls, { depth: null })).not.toContain('test-key')
  })

  it.each([
    '/tmdb/person/abc',
    '/tmdb/movie/abc',
    '/tmdb/person/287/recommendations',
    '/tmdb/tv/1/season/..%2F..%2F..%2Fconfiguration',
    '/tmdb/tv/..%2Fmovie/season/1',
  ])('never forwards an unexpected path: %s', async (path) => {
    expect((await client.get(path)).status).toBe(400)
    expect(get).not.toHaveBeenCalled()
  })

  const nothing = { cast: [], trailerUrl: null, watchProviders: null }
  const appended = (credits: string) => ({
    append_to_response: `${credits},videos,watch/providers`,
    include_video_language: 'fr,en,null',
  })

  it('asks TMDB once for simultaneous and repeated calls', async () => {
    get.mockResolvedValue({ data: { id: 1396 } })
    await Promise.all([client.get('/tmdb/tv/1396'), client.get('/tmdb/tv/1396')])
    const res = await client.get('/tmdb/tv/1396')

    expect(res.body).toEqual({ id: 1396, ...nothing })
    expect(get).toHaveBeenCalledTimes(1)
  })

  it('does not keep a failure in the cache', async () => {
    refuse(404)
    await client.get('/tmdb/movie/7')
    get.mockResolvedValue({ data: { id: 7 } })

    expect((await client.get('/tmdb/movie/7')).body).toEqual({ id: 7, ...nothing })
  })

  it('gets the cast of a movie in the same request as its record', async () => {
    const actor = { id: 287, name: 'Brad Pitt', character: 'Tyler', profile_path: '/b.jpg' }
    get.mockResolvedValue({ data: { id: 550, credits: { cast: [actor], crew: [] } } })

    const res = await client.get('/tmdb/movie/550')

    expect(get).toHaveBeenCalledTimes(1)
    expect(get).toHaveBeenCalledWith('/movie/550', { params: appended('credits') })
    expect(res.body).toEqual({
      id: 550,
      ...nothing,
      cast: [{ id: 287, name: 'Brad Pitt', character: 'Tyler', profilePath: '/b.jpg' }],
    })
  })

  it('gets the cast of all the seasons of a show, limited to the first roles', async () => {
    const cast = Array.from({ length: 30 }, (_, id) => ({
      id,
      name: `Actor ${id}`,
      profile_path: null,
      roles: [{ character: 'Walter' }, { character: 'Heisenberg' }],
    }))
    get.mockResolvedValue({ data: { id: 60, aggregate_credits: { cast } } })

    const res = await client.get('/tmdb/tv/60')

    expect(get).toHaveBeenCalledWith('/tv/60', { params: appended('aggregate_credits') })
    expect(res.body.cast).toHaveLength(20)
    expect(res.body.cast[0].character).toBe('Walter, Heisenberg')
    expect(res.body).not.toHaveProperty('aggregate_credits')
  })

  it('picks the official French trailer over any other video', async () => {
    const video = (key: string, type: string, iso_639_1: string, official = true) => ({
      key,
      type,
      iso_639_1,
      official,
      site: 'YouTube',
      published_at: '2020-01-01T00:00:00.000Z',
    })
    const results = [
      video('teaser', 'Teaser', 'fr'),
      video('english', 'Trailer', 'en'),
      video('fan', 'Trailer', 'fr', false),
      video('french', 'Trailer', 'fr'),
      video('clip', 'Clip', 'fr'),
    ]
    get.mockResolvedValue({ data: { id: 551, videos: { results } } })

    const res = await client.get('/tmdb/movie/551')

    expect(res.body.trailerUrl).toBe('https://www.youtube.com/watch?v=french')
    expect(res.body).not.toHaveProperty('videos')
  })

  it('lists the French platforms, without the variants of a same one', async () => {
    const provider = (provider_id: number, provider_name: string) => ({
      provider_id,
      provider_name,
      logo_path: `/${provider_id}.jpg`,
      display_priority: provider_id,
    })
    const FR = {
      link: 'https://www.themoviedb.org/movie/552/watch?locale=FR',
      flatrate: [provider(8, 'Netflix'), provider(1796, 'Netflix Standard with Ads')],
      free: [provider(234, 'Arte')],
      rent: [provider(2, 'Apple TV')],
      buy: [provider(2, 'Apple TV')],
    }
    const US = { link: 'https://example.com', flatrate: [provider(9, 'Prime Video')] }
    get.mockResolvedValue({ data: { id: 552, 'watch/providers': { results: { FR, US } } } })

    const res = await client.get('/tmdb/movie/552')

    expect(res.body.watchProviders).toEqual({
      link: FR.link,
      stream: [
        { id: 8, name: 'Netflix', logoPath: '/8.jpg' },
        { id: 234, name: 'Arte', logoPath: '/234.jpg' },
      ],
      paid: [{ id: 2, name: 'Apple TV', logoPath: '/2.jpg' }],
    })
    expect(res.body).not.toHaveProperty('watch/providers')
  })

  it('splits a filmography into movies and shows, without doubles nor talk shows', async () => {
    const movie = (id: number, release_date: string) => ({
      id,
      media_type: 'movie',
      title: `Movie ${id}`,
      release_date,
      genre_ids: [18],
    })
    const show = (id: number, genre: number) => ({
      id,
      media_type: 'tv',
      name: `Show ${id}`,
      first_air_date: '2000-01-01',
      genre_ids: [genre],
    })
    const credits = [
      movie(1, '1999-10-15'),
      movie(2, ''),
      movie(3, '2019-07-24'),
      movie(1, '1999-10-15'),
      show(4, 18),
      show(5, 10767),
    ]
    get.mockResolvedValue({ data: { id: 287, combined_credits: { cast: credits } } })

    const res = await client.get('/tmdb/person/287')

    expect(get).toHaveBeenCalledTimes(1)
    expect(get).toHaveBeenCalledWith('/person/287', {
      params: { append_to_response: 'combined_credits' },
    })
    expect(res.body.movies.map(({ id }: { id: number }) => id)).toEqual([3, 1, 2])
    expect(res.body.shows.map(({ id }: { id: number }) => id)).toEqual([4])
  })

  it('answers 404 for a person unknown to TMDB', async () => {
    refuse(404)
    const res = await client.get('/tmdb/person/999')
    expect(res.status).toBe(404)
    expect(res.body.message).toBe('Personne introuvable')
  })
})
