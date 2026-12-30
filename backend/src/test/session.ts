import request from 'supertest'
import type { Express } from 'express'
import { db } from '@db/client'
import { users } from '@db/schema'
import { createSession } from '@services/sessionService'

// A client logged in as a new user, straight from the database: the login routes have their own tests
export const createClient = (app: Express, email: string) => {
  const user = db
    .insert(users)
    .values({ email, passwordHash: 'unused', createdAt: new Date() })
    .returning()
    .get()
  return request.agent(app).set('Cookie', `session=${createSession(user.id)}`)
}
