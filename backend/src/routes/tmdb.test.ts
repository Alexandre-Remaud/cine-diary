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

  it('lists as upcoming only the movies released after today', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-31T12:00:00Z') })
    await client.get('/tmdb/movie/upcoming')
    vi.useRealTimers()

    expect(get).toHaveBeenCalledWith('/discover/movie', {
      params: { 'primary_release_date.gte': '2027-01-01', sort_by: 'popularity.desc' },
    })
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

  it('asks TMDB once for simultaneous and repeated calls', async () => {
    get.mockResolvedValue({ data: { id: 1396 } })
    await Promise.all([client.get('/tmdb/tv/1396'), client.get('/tmdb/tv/1396')])
    const res = await client.get('/tmdb/tv/1396')

    expect(res.body).toEqual({ id: 1396, cast: [] })
    expect(get).toHaveBeenCalledTimes(1)
  })

  it('does not keep a failure in the cache', async () => {
    refuse(404)
    await client.get('/tmdb/movie/7')
    get.mockResolvedValue({ data: { id: 7 } })

    expect((await client.get('/tmdb/movie/7')).body).toEqual({ id: 7, cast: [] })
  })

  it('gets the cast of a movie in the same request as its record', async () => {
    const actor = { id: 287, name: 'Brad Pitt', character: 'Tyler', profile_path: '/b.jpg' }
    get.mockResolvedValue({ data: { id: 550, credits: { cast: [actor], crew: [] } } })

    const res = await client.get('/tmdb/movie/550')

    expect(get).toHaveBeenCalledTimes(1)
    expect(get).toHaveBeenCalledWith('/movie/550', { params: { append_to_response: 'credits' } })
    expect(res.body).toEqual({
      id: 550,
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

    expect(get).toHaveBeenCalledWith('/tv/60', {
      params: { append_to_response: 'aggregate_credits' },
    })
    expect(res.body.cast).toHaveLength(20)
    expect(res.body.cast[0].character).toBe('Walter, Heisenberg')
    expect(res.body).not.toHaveProperty('aggregate_credits')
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
