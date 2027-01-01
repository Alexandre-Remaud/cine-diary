import { z } from 'zod'

export const recapParamsSchema = z.object({ year: z.coerce.number().int().min(1900).max(2999) })

export const sharedRecapParamsSchema = z.object({ token: z.string().min(1).max(100) })
