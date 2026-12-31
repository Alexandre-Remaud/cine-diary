import { createTransport } from 'nodemailer'
import AppError from '@utils/AppError'

const HOUR = 60 * 60 * 1000
const MAX_PER_ADDRESS = 3
// OVH gives no limit for the mailbox, which other sites may use too: it must not be blocked for sending too much
const MAX_IN_ALL = 60

interface Mail {
  to: string
  subject: string
  text: string
}

export const getAppUrl = (path: string, query: Record<string, string> = {}): string => {
  const url = new URL(path, process.env.APP_URL || 'http://localhost:5173')
  for (const [name, value] of Object.entries(query)) url.searchParams.set(name, value)
  return url.href
}

const isConfigured = () =>
  !!(process.env.SMTP_HOST && process.env.MAIL_ADDRESS && process.env.MAIL_PASSWORD)

// In development, the emails are written in the console
export const isMailAvailable = (): boolean =>
  isConfigured() || process.env.NODE_ENV !== 'production'

let hour = { start: 0, total: 0, byAddress: new Map<string, number>() }

// To be called before each email that a visitor asks for. Tells whether this address may get one.
export const claimMail = (address: string): boolean => {
  if (Date.now() - hour.start >= HOUR) hour = { start: Date.now(), total: 0, byAddress: new Map() }
  const count = hour.byAddress.get(address) ?? 0
  if (count >= MAX_PER_ADDRESS) return false
  if (hour.total >= MAX_IN_ALL)
    throw new AppError('Trop de demandes, réessayez dans une heure', 503)
  hour.total++
  hour.byAddress.set(address, count + 1)
  return true
}

export const sendMail = async ({ to, subject, text }: Mail): Promise<void> => {
  if (!isConfigured()) {
    if (process.env.NODE_ENV !== 'test') console.log(`Email to ${to}: ${subject}\n\n${text}`)
    return
  }
  const { SMTP_HOST, SMTP_PORT, MAIL_ADDRESS, MAIL_PASSWORD } = process.env
  try {
    await createTransport({
      host: SMTP_HOST,
      port: Number(SMTP_PORT || 465),
      secure: true,
      auth: { user: MAIL_ADDRESS, pass: MAIL_PASSWORD },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
    }).sendMail({ from: { name: 'CineDiary', address: MAIL_ADDRESS! }, to, subject, text })
  } catch (error) {
    console.error('Email not sent:', error instanceof Error ? error.message : error)
    throw new AppError('L’e-mail n’a pas pu être envoyé, réessayez plus tard', 503)
  }
}
