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

  it.each(['/movie/trending', '/search?query=alien', '/tv/1396', '/tv/1396/season/1'])(
    'refuses guests, without calling TMDB: %s',
    async (path) => {
      expect((await request(app).get(`/tmdb${path}`)).status).toBe(401)
      expect(get).not.toHaveBeenCalled()
    },
  )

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
    '/tmdb/person/287',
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

    expect(res.body).toEqual({ id: 1396 })
    expect(get).toHaveBeenCalledTimes(1)
  })

  it('does not keep a failure in the cache', async () => {
    refuse(404)
    await client.get('/tmdb/movie/7')
    get.mockResolvedValue({ data: { id: 7 } })

    expect((await client.get('/tmdb/movie/7')).body).toEqual({ id: 7 })
  })
})
