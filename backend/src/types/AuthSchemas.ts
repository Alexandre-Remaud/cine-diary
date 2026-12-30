import { z } from 'zod'

const email = z.string().trim().toLowerCase().email('Email invalide')

export const registerSchema = z.object({
  email,
  password: z.string().min(6, 'Le mot de passe doit contenir au moins 6 caractères'),
})

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Le mot de passe est requis'),
})

export type RegisterInput = z.infer<typeof registerSchema>
export type LoginInput = z.infer<typeof loginSchema>
