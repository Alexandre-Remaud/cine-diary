import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto'
import type { Challenge, ChallengeProof } from '@shared/types/challenge.d.ts'

// Against robots, without any third party nor cookie: the browser has to find a secret number by
// trying them all, about a second of work. Nothing for a person, a lot for thousands of accounts.
const MAX_NUMBER = 60_000
const CHALLENGE_TTL = 10 * 60 * 1000

// Lost at each restart, with the challenges in progress
const key = randomBytes(32)
// Each one is worth a single request. Kept until it expires.
const used = new Map<string, number>()

const digest = (salt: string, number: number) =>
  createHash('sha256').update(`${salt}.${number}`).digest('hex')
const sign = (salt: string, hash: string) =>
  createHmac('sha256', key).update(`${salt}.${hash}`).digest('hex')

export const createChallenge = (): Challenge => {
  const salt = `${Date.now() + CHALLENGE_TTL}.${randomBytes(16).toString('hex')}`
  const hash = digest(salt, randomInt(MAX_NUMBER + 1))
  return { salt, hash, signature: sign(salt, hash), maxNumber: MAX_NUMBER }
}

export const checkProof = ({ salt, number, signature }: ChallengeProof): boolean => {
  const now = Date.now()
  for (const [old, expiresAt] of used) if (expiresAt < now) used.delete(old)

  const expected = Buffer.from(sign(salt, digest(salt, number)))
  const given = Buffer.from(signature)
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return false
  const expiresAt = Number(salt.split('.')[0])
  if (expiresAt < now || used.has(salt)) return false
  used.set(salt, expiresAt)
  return true
}
