export type PublicUser = {
  id: number
  email: string
  nickname: string | null
}

// What authMiddleware leaves in res.locals
export type AuthLocals = { user: PublicUser }
