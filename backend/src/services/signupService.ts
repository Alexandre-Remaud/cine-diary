import { createHash, randomBytes } from 'node:crypto'
import bcrypt from 'bcryptjs'
import { eq, lt } from 'drizzle-orm'
import { db } from '@db/client'
import { signupRequests, users } from '@db/schema'
import { BCRYPT_ROUNDS, insertUser } from '@services/authService'
import { getAppUrl, isMailAvailable, sendMail } from '@services/mailService'
import { PublicUser } from '@shared-types/AuthLocals'
import AppError from '@utils/AppError'

const SIGNUP_TTL = 24 * 60 * 60 * 1000

const hash = (token: string) => createHash('sha256').update(token).digest('hex')

// Closed once deployed, unless REGISTRATION=open and the emails can be checked. Read at each call,
// for the tests.
export const isRegistrationOpen = (): boolean =>
  process.env.NODE_ENV !== 'production' ||
  (process.env.REGISTRATION === 'open' && isMailAvailable())

export const deleteExpiredSignups = (): void => {
  db.delete(signupRequests).where(lt(signupRequests.expiresAt, new Date())).run()
}

// The password is only chosen once the link is opened: else someone could prepare an account with
// the email of someone else, and keep its password
export const requestSignup = async (email: string): Promise<void> => {
  if (db.select({ id: users.id }).from(users).where(eq(users.email, email)).get()) {
    return sendMail({
      to: email,
      subject: 'Votre compte sur Déjà vu',
      text: [
        'Bonjour,',
        'Quelqu’un, sans doute vous, a demandé un compte sur Déjà vu avec cette adresse. Elle en a déjà un :',
        getAppUrl('/login'),
        'Mot de passe oublié ? Choisissez-en un nouveau :',
        getAppUrl('/forgot-password'),
        'Si vous n’avez rien demandé, ignorez cet e-mail.',
      ].join('\n\n'),
    })
  }

  const token = randomBytes(32).toString('base64url')
  const request = { tokenHash: hash(token), expiresAt: new Date(Date.now() + SIGNUP_TTL) }
  db.insert(signupRequests)
    .values({ email, ...request })
    .onConflictDoUpdate({ target: signupRequests.email, set: request })
    .run()
  await sendMail({
    to: email,
    subject: 'Créez votre compte sur Déjà vu',
    text: [
      'Bonjour,',
      'Pour confirmer votre adresse et créer votre compte, ouvrez ce lien dans les 24 heures :',
      getAppUrl('/register', { token }),
      'Si vous n’avez rien demandé, ignorez cet e-mail : aucun compte ne sera créé.',
    ].join('\n\n'),
  })
}

export const confirmSignup = async (token: string, password: string): Promise<PublicUser> => {
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)
  return db.transaction(() => {
    deleteExpiredSignups()
    const request = db
      .delete(signupRequests)
      .where(eq(signupRequests.tokenHash, hash(token)))
      .returning()
      .get()
    if (!request) throw new AppError('Lien invalide, expiré ou déjà utilisé', 400)
    return insertUser(request.email, passwordHash)
  })
}
