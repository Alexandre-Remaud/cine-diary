import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import express from 'express'
import jwt from 'jsonwebtoken'
import request from 'supertest'
import DiaryEntryModel from '@models/DiaryEntry'
import WatchlistEntryModel from '@models/WatchlistEntry'
import errorHandler from '@middlewares/errorHandler'
import diary from './diary'

const userId = '64b000000000000000000001'
const app = express().use(express.json()).use('/diary', diary).use(errorHandler)

describe('diary routes', () => {
  let authorization: string
  const findOneAndUpdate = vi.spyOn(DiaryEntryModel, 'findOneAndUpdate')
  const deleteOne = vi.spyOn(DiaryEntryModel, 'deleteOne')
  const unlist = vi.spyOn(WatchlistEntryModel, 'deleteOne')

  beforeEach(() => {
    vi.stubEnv('JWT_SECRET', 'test-secret')
    authorization = `Bearer ${jwt.sign({ id: userId, role: 'user' }, 'test-secret')}`
    unlist.mockResolvedValue({ acknowledged: true, deletedCount: 0 })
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
    const res = await request(app).get('/diary')
    expect(res.status).toBe(401)
  })

  it('marks a title as watched now, without rating nor comment', async () => {
    const before = Date.now()
    const res = await put('/diary/movie/550', { title: 'Fight Club', posterPath: '/abc.jpg' })

    expect(res.status).toBe(200)
    expect(res.body).toEqual({
      mediaType: 'movie',
      tmdbId: 550,
      seasonNumber: null,
      title: 'Fight Club',
      posterPath: '/abc.jpg',
      firstWatchedAt: expect.any(String),
      lastWatchedAt: res.body.firstWatchedAt,
      rating: null,
      comment: null,
    })
    expect(Date.parse(res.body.firstWatchedAt)).toBeGreaterThanOrEqual(before)
    expect(findOneAndUpdate.mock.calls[0][0]).toMatchObject({ user: userId })
  })

  it('never takes the dates or the user from the client, and keeps the dates on update', async () => {
    await put('/diary/tv/1396', {
      title: 'Breaking Bad',
      rating: 9,
      comment: '  Superbe  ',
      firstWatchedAt: '2000-01-01',
      lastWatchedAt: '2000-01-01',
      user: 'someone-else',
    })

    const [filter, update] = findOneAndUpdate.mock.calls[0] as unknown as [object, object]
    expect(filter).toEqual({ user: userId, mediaType: 'tv', tmdbId: 1396, seasonNumber: null })
    expect(update).toEqual({
      $set: { title: 'Breaking Bad', posterPath: null, rating: 9, comment: 'Superbe' },
      $setOnInsert: { firstWatchedAt: expect.any(Date), lastWatchedAt: expect.any(Date) },
    })
  })

  it('rates a season on its own', async () => {
    const res = await put('/diary/tv/1396/season/2', { title: 'Breaking Bad', rating: 8 })

    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ tmdbId: 1396, seasonNumber: 2, rating: 8 })
  })

  it('only moves the last viewing on a rewatch', async () => {
    findOneAndUpdate.mockResolvedValue(null)
    const res = await request(app)
      .post('/diary/tv/1396/season/2/rewatch')
      .set('Authorization', authorization)

    expect(res.status).toBe(404)
    const [filter, update] = findOneAndUpdate.mock.calls[0] as unknown as [object, object]
    expect(filter).toEqual({ user: userId, mediaType: 'tv', tmdbId: 1396, seasonNumber: 2 })
    expect(update).toEqual({ $set: { lastWatchedAt: expect.any(Date) } })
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
    const res = await put(path, body)
    expect(res.status).toBe(400)
    expect(findOneAndUpdate).not.toHaveBeenCalled()
  })

  it('takes a watched title out of the watchlist', async () => {
    await put('/diary/movie/550', { title: 'Fight Club' })
    expect(unlist).toHaveBeenCalledExactlyOnceWith({
      user: userId,
      mediaType: 'movie',
      tmdbId: 550,
    })
  })

  it('keeps a show in the watchlist when only a season is watched', async () => {
    await put('/diary/tv/1396/season/1', { title: 'Breaking Bad' })
    expect(unlist).not.toHaveBeenCalled()
  })

  it('only deletes the entries of the current user', async () => {
    deleteOne.mockResolvedValue({ acknowledged: true, deletedCount: 0 })
    const res = await request(app).delete('/diary/movie/550').set('Authorization', authorization)

    expect(res.status).toBe(404)
    expect(deleteOne).toHaveBeenCalledWith({
      user: userId,
      mediaType: 'movie',
      tmdbId: 550,
      seasonNumber: null,
    })
  })
})
