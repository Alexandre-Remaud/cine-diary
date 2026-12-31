import type { Challenge, ChallengeProof } from '@shared/types/challenge.d.ts'

const BATCH = 1000

const digest = async (text: string) => {
  const bytes = new Uint8Array(
    await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)),
  )
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

// Proves to the API that this is worth a second of work, which robots avoid
export async function solveChallenge(challenge: Challenge): Promise<ChallengeProof> {
  const { salt, hash, signature, maxNumber } = challenge
  for (let start = 0; start <= maxNumber; start += BATCH) {
    // Together, as waiting for each one would take far longer
    const hashes = await Promise.all(
      Array.from({ length: BATCH }, (_, index) => digest(`${salt}.${start + index}`)),
    )
    const index = hashes.indexOf(hash)
    if (index >= 0) return { salt, signature, number: start + index }
  }
  throw new Error('No solution')
}
