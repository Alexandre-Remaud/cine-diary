// A number to find: the one whose SHA-256, as `salt.number`, is `hash`
export interface Challenge {
  salt: string
  hash: string
  signature: string
  maxNumber: number
}

export interface ChallengeProof {
  salt: string
  signature: string
  number: number
}
