export type PublicUser = {
  id: number
  email: string
}

// What authMiddleware leaves in res.locals
export type AuthLocals = { user: PublicUser }
