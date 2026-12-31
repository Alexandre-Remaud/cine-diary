import { createHash, randomBytes } from 'node:crypto'
import bcrypt from 'bcryptjs'
import { eq, lt } from 'drizzle-orm'
import { db } from '@db/client'
import { passwordResets, users } from '@db/schema'
import { BCRYPT_ROUNDS, publicUser } from '@services/authService'
import { getAppUrl, sendMail } from '@services/mailService'
import { deleteUserSessions } from '@services/sessionService'
import { PublicUser } from '@shared-types/AuthLocals'
import AppError from '@utils/AppError'

const RESET_TTL = 24 * 60 * 60 * 1000

const hash = (token: string) => createHash('sha256').update(token).digest('hex')

// Returns null when no account has this email. A new link replaces the previous one.
export const createPasswordReset = (email: string): string | null => {
  const user = db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email.trim().toLowerCase()))
    .get()
  if (!user) return null

  const token = randomBytes(32).toString('base64url')
  const reset = { tokenHash: hash(token), expiresAt: new Date(Date.now() + RESET_TTL) }
  db.insert(passwordResets)
    .values({ userId: user.id, ...reset })
    .onConflictDoUpdate({ target: passwordResets.userId, set: reset })
    .run()
  return token
}

// Does not wait for the email, as the time taken would tell whether the account exists
export const requestPasswordReset = (email: string): void => {
  const token = createPasswordReset(email)
  if (!token) return
  sendMail({
    to: email,
    subject: 'Nouveau mot de passe pour Déjà vu',
    text: [
      'Bonjour,',
      'Pour choisir un nouveau mot de passe, ouvrez ce lien dans les 24 heures :',
      getAppUrl('/reset-password', { token }),
      'Si vous n’avez rien demandé, ignorez cet e-mail : votre mot de passe ne change pas.',
    ].join('\n\n'),
  }).catch(() => {})
}

// Also closes every session, as someone else may know the forgotten password
export const resetPassword = async (token: string, password: string): Promise<PublicUser> => {
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)
  return db.transaction(() => {
    db.delete(passwordResets).where(lt(passwordResets.expiresAt, new Date())).run()
    const reset = db
      .delete(passwordResets)
      .where(eq(passwordResets.tokenHash, hash(token)))
      .returning()
      .get()
    if (!reset) throw new AppError('Lien invalide, expiré ou déjà utilisé', 400)
    deleteUserSessions(reset.userId)
    return db
      .update(users)
      .set({ passwordHash })
      .where(eq(users.id, reset.userId))
      .returning(publicUser)
      .get()
  })
}
