import { z } from 'zod'

const email = z.string().trim().toLowerCase().email('Email invalide')

// Only for a password being chosen: the ones of the existing accounts may not follow these rules.
// The front-end lists the same ones, see PASSWORD_RULES in frontend/src/utils/validation.ts
const newPassword = z
  .string()
  .min(8, 'Le mot de passe doit contenir au moins 8 caractères')
  .regex(/\d/, 'Le mot de passe doit contenir un chiffre')
  .regex(/[^\p{L}\p{M}\p{N}\s]/u, 'Le mot de passe doit contenir un caractère spécial')

export const registerSchema = z.object({
  email,
  password: newPassword,
})

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Le mot de passe est requis'),
})

export type RegisterInput = z.infer<typeof registerSchema>
export type LoginInput = z.infer<typeof loginSchema>
