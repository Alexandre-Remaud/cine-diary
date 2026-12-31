import bcrypt from 'bcryptjs'
import { eq } from 'drizzle-orm'
import { db } from '@db/client'
import { users } from '@db/schema'
import { useInvitation } from '@services/invitationService'
import { PublicUser } from '@shared-types/AuthLocals'
import AppError from '@utils/AppError'

// The only columns that may leave the API
export const publicUser = {
  id: users.id,
  email: users.email,
  nickname: users.nickname,
  isAdmin: users.isAdmin,
}

export const BCRYPT_ROUNDS = 10
// Compared when the email is unknown, so that the answer takes as long as for a wrong password
const UNKNOWN_USER_HASH = bcrypt.hashSync('unknown user', BCRYPT_ROUNDS)

export const checkCredentials = async (email: string, password: string): Promise<PublicUser> => {
  const user = db.select().from(users).where(eq(users.email, email)).get()
  const matches = await bcrypt.compare(password, user?.passwordHash ?? UNKNOWN_USER_HASH)
  if (!user || !matches) throw new AppError('Email ou mot de passe incorrect', 401)
  return { id: user.id, email: user.email, nickname: user.nickname, isAdmin: user.isAdmin }
}

// To be called in a transaction with what allows this account
export const insertUser = (email: string, passwordHash: string): PublicUser => {
  const isAdmin = !db.select({ id: users.id }).from(users).get()
  const user = db
    .insert(users)
    .values({ email, passwordHash, isAdmin, createdAt: new Date() })
    .onConflictDoNothing()
    .returning(publicUser)
    .get()
  if (!user) throw new AppError('Email déjà utilisé', 409)
  return user
}

export const createInvitedUser = async (
  email: string,
  password: string,
  invitation?: string,
): Promise<PublicUser> => {
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)
  // A refused email leaves the invitation unused
  return db.transaction(() => {
    if (!invitation || !useInvitation(invitation))
      throw new AppError('Invitation invalide, expirée ou déjà utilisée', 400)
    return insertUser(email, passwordHash)
  })
}

export const setNickname = (userId: number, nickname: string | null): PublicUser =>
  db.update(users).set({ nickname }).where(eq(users.id, userId)).returning(publicUser).get()

// Not a 401, which would tell the front-end that the session is over
const confirmPassword = async (userId: number, password: string) => {
  const user = db.select().from(users).where(eq(users.id, userId)).get()
  if (!user || !(await bcrypt.compare(password, user.passwordHash)))
    throw new AppError('Mot de passe actuel incorrect', 400)
}

export const changePassword = async (userId: number, current: string, next: string) => {
  await confirmPassword(userId, current)
  const passwordHash = await bcrypt.hash(next, BCRYPT_ROUNDS)
  db.update(users).set({ passwordHash }).where(eq(users.id, userId)).run()
}

// The sessions, the diary, the watchlist and the progress go with it, see the foreign keys
export const deleteUser = async (userId: number, password: string) => {
  await confirmPassword(userId, password)
  db.delete(users).where(eq(users.id, userId)).run()
}
