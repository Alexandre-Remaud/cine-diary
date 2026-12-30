import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import axios from 'axios'
import express from 'express'
import request from 'supertest'
import errorHandler from '@middlewares/errorHandler'

const get = vi.fn()

describe('GET /tmdb/search', async () => {
  vi.stubEnv('TMDB_API_KEY', 'test-key')
  vi.spyOn(axios, 'create').mockReturnValue({ get } as never)
  const { default: tmdb } = await import('./tmdb')
  const app = express().use('/tmdb', tmdb).use(errorHandler)
  const search = (params: object) => request(app).get('/tmdb/search').query(params)

  beforeEach(() => {
    get.mockReset()
    get.mockResolvedValue({ data: { results: [], page: 1, total_pages: 1 } })
  })

  afterAll(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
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
})
