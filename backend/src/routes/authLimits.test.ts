import { expect, it } from 'vitest'
import express from 'express'
import request from 'supertest'
import errorHandler from '@middlewares/errorHandler'
import auth from './auth'

const app = express().use(express.json()).use('/auth', auth).use(errorHandler)

it.each([
  ['/auth/login', 5],
  ['/auth/register', 10],
  ['/auth/signup', 10],
])('limits the calls to %s to %i', async (path, limit) => {
  const statuses: number[] = []
  for (let i = 0; i <= limit; i++) statuses.push((await request(app).post(path).send({})).status)

  expect(statuses).toEqual([...Array(limit).fill(400), 429])
})

it('limits the password guesses of a logged in user, whatever the route', async () => {
  const statuses = [
    (await request(app).delete('/auth/me')).status,
    (await request(app).delete('/auth/me')).status,
  ]
  for (let i = 0; i < 4; i++) statuses.push((await request(app).put('/auth/password')).status)

  expect(statuses).toEqual([...Array(5).fill(401), 429])
})
