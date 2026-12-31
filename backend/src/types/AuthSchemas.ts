import { z } from 'zod'

const email = z.string().trim().toLowerCase().email('Email invalide')

// Only for a password being chosen: the ones of the existing accounts may not follow these rules.
// The front-end lists the same ones, see PASSWORD_RULES in frontend/src/utils/validation.ts
const newPassword = z
  .string()
  .min(8, 'Le mot de passe doit contenir au moins 8 caractères')
  .regex(/\d/, 'Le mot de passe doit contenir un chiffre')
  .regex(/[^\p{L}\p{M}\p{N}\s]/u, 'Le mot de passe doit contenir un caractère spécial')

const currentPassword = z.string().min(1, 'Le mot de passe est requis')

export const registerSchema = z.object({
  email,
  password: newPassword,
  invitation: z.string().optional(),
})

// A request that sends an email, with the answer to a challenge, see challengeService
export const emailRequestSchema = z.object({
  email,
  proof: z.object({ salt: z.string(), signature: z.string(), number: z.number().int() }),
})

export const confirmSignupSchema = z.object({ token: z.string().min(1), password: newPassword })

export const loginSchema = z.object({
  email,
  password: currentPassword,
})

export const profileSchema = z.object({
  // Emptied to go back to the email
  nickname: z
    .string()
    .trim()
    .max(30, 'Le pseudo ne doit pas dépasser 30 caractères')
    .transform((nickname) => nickname || null),
})

export const changePasswordSchema = z.object({ currentPassword, newPassword })

export const resetPasswordSchema = z.object({ token: z.string().min(1), password: newPassword })

export const deleteAccountSchema = z.object({ password: currentPassword })

export type RegisterInput = z.infer<typeof registerSchema>
export type EmailRequestInput = z.infer<typeof emailRequestSchema>
export type ConfirmSignupInput = z.infer<typeof confirmSignupSchema>
export type LoginInput = z.infer<typeof loginSchema>
export type ProfileInput = z.infer<typeof profileSchema>
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>
export type DeleteAccountInput = z.infer<typeof deleteAccountSchema>
