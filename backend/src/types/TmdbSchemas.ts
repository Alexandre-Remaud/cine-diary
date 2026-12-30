import { z } from 'zod'
import type { TmdbOrigin } from '@shared/types/tmdb.d.ts'

// TMDB refuses to go further, even when it announces more pages
export const TMDB_MAX_PAGE = 500

const ORIGINS = ['anglophone', 'europe', 'asia'] as const satisfies TmdbOrigin[]

export const originQuerySchema = z.object({
  // Several of them are separated by commas
  origin: z
    .string()
    .transform((origins) => origins.split(','))
    .pipe(z.array(z.enum(ORIGINS)))
    .default([]),
})

export const searchQuerySchema = z.object({
  query: z.string().trim().min(1, 'La recherche est vide').max(200),
  type: z.enum(['all', 'movie', 'tv']).default('all'),
  page: z.coerce.number().int().min(1).max(TMDB_MAX_PAGE).default(1),
})

export const discoverParamsSchema = z.object({
  type: z.enum(['movie', 'tv']),
})

export const discoverQuerySchema = originQuerySchema.extend({
  genre: z.coerce.number().int().positive(),
  sort: z.enum(['popular', 'top']).default('popular'),
  page: z.coerce.number().int().min(1).max(TMDB_MAX_PAGE).default(1),
})

export const mediaParamsSchema = z.object({
  type: z.enum(['movie', 'tv']),
  id: z.coerce.number().int().positive(),
})

export const personParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
})

export const seasonParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
  seasonNumber: z.coerce.number().int().min(0),
})

export type MediaParams = z.infer<typeof mediaParamsSchema>
export type SearchQuery = z.infer<typeof searchQuerySchema>
export type DiscoverQuery = z.infer<typeof discoverParamsSchema> &
  z.infer<typeof discoverQuerySchema>
