import { afterEach, describe, expect, it, vi } from 'vitest'
import { Response } from 'express'
import User from '@models/User'
import AuthenticatedRequest from '@shared-types/AuthMiddleware'
import { getMe } from './authController'

describe('getMe', () => {
  afterEach(() => vi.restoreAllMocks())

  it('only exposes the public fields of the user', async () => {
    const user = new User({
      email: 'test@example.com',
      password: 'hashed-password',
      refreshTokens: [{ token: 'refresh-token', expiresAt: new Date() }],
    })
    vi.spyOn(User, 'findById').mockResolvedValue(user)
    const res = { json: vi.fn() }

    await getMe(
      { user: { id: user.id, role: 'user' } } as AuthenticatedRequest,
      res as unknown as Response,
      vi.fn(),
    )

    const body = JSON.parse(JSON.stringify(res.json.mock.calls[0][0]))
    expect(body.user).toEqual({ id: user.id, email: 'test@example.com' })
  })
})
