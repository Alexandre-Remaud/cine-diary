import bcrypt from 'bcryptjs'
import { eq } from 'drizzle-orm'
import { db } from '@db/client'
import { users } from '@db/schema'
import { PublicUser } from '@shared-types/AuthLocals'
import AppError from '@utils/AppError'

const BCRYPT_ROUNDS = 10
// Compared when the email is unknown, so that the answer takes as long as for a wrong password
const UNKNOWN_USER_HASH = bcrypt.hashSync('unknown user', BCRYPT_ROUNDS)

export const checkCredentials = async (email: string, password: string): Promise<PublicUser> => {
  const user = db.select().from(users).where(eq(users.email, email)).get()
  const matches = await bcrypt.compare(password, user?.passwordHash ?? UNKNOWN_USER_HASH)
  if (!user || !matches) throw new AppError('Email ou mot de passe incorrect', 401)
  return { id: user.id, email: user.email }
}

export const createUser = async (email: string, password: string): Promise<PublicUser> => {
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)
  const user = db
    .insert(users)
    .values({ email, passwordHash, createdAt: new Date() })
    .onConflictDoNothing()
    .returning({ id: users.id, email: users.email })
    .get()
  if (!user) throw new AppError('Email déjà utilisé', 409)
  return user
}
