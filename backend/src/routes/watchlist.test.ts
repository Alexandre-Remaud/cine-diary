import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import express from 'express'
import jwt from 'jsonwebtoken'
import request from 'supertest'
import WatchlistEntryModel from '@models/WatchlistEntry'
import errorHandler from '@middlewares/errorHandler'
import watchlist from './watchlist'

const userId = '64b000000000000000000001'
const app = express().use(express.json()).use('/watchlist', watchlist).use(errorHandler)

describe('watchlist routes', () => {
  let authorization: string
  const findOneAndUpdate = vi.spyOn(WatchlistEntryModel, 'findOneAndUpdate')
  const deleteOne = vi.spyOn(WatchlistEntryModel, 'deleteOne')

  beforeEach(() => {
    vi.stubEnv('JWT_SECRET', 'test-secret')
    authorization = `Bearer ${jwt.sign({ id: userId, role: 'user' }, 'test-secret')}`
    findOneAndUpdate.mockImplementation(((filter: object, update: Record<string, object>) =>
      Promise.resolve({ ...filter, ...update.$set, ...update.$setOnInsert })) as never)
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.clearAllMocks()
  })

  const put = (path: string, body: object) =>
    request(app).put(path).set('Authorization', authorization).send(body)

  it('requires a session', async () => {
    expect((await request(app).get('/watchlist')).status).toBe(401)
  })

  it('adds a title for the current user, and keeps its date when it is added again', async () => {
    const res = await put('/watchlist/tv/1396', {
      title: 'Breaking Bad',
      posterPath: '/abc.jpg',
      addedAt: '2000-01-01',
      user: 'someone-else',
    })

    expect(res.body).toEqual({
      mediaType: 'tv',
      tmdbId: 1396,
      title: 'Breaking Bad',
      posterPath: '/abc.jpg',
      addedAt: expect.any(String),
    })
    const [filter, update] = findOneAndUpdate.mock.calls[0] as unknown as [object, object]
    expect(filter).toEqual({ user: userId, mediaType: 'tv', tmdbId: 1396 })
    expect(update).toEqual({
      $set: { title: 'Breaking Bad', posterPath: '/abc.jpg' },
      $setOnInsert: { addedAt: expect.any(Date) },
    })
  })

  it.each([
    ['/watchlist/movie/550', {}],
    ['/watchlist/movie/550', { title: 'Fight Club', posterPath: '//evil.example/a.jpg' }],
    ['/watchlist/person/550', { title: 'Brad Pitt' }],
    ['/watchlist/movie/abc', { title: 'Fight Club' }],
  ])('refuses invalid input: PUT %s %o', async (path, body) => {
    expect((await put(path, body)).status).toBe(400)
    expect(findOneAndUpdate).not.toHaveBeenCalled()
  })

  it('only removes the titles of the current user', async () => {
    deleteOne.mockResolvedValue({ acknowledged: true, deletedCount: 1 })
    const res = await request(app)
      .delete('/watchlist/movie/550')
      .set('Authorization', authorization)

    expect(res.status).toBe(204)
    expect(deleteOne).toHaveBeenCalledWith({ user: userId, mediaType: 'movie', tmdbId: 550 })
  })
})
