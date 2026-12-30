import { z } from 'zod'

// TMDB refuses to go further, even when it announces more pages
export const TMDB_MAX_PAGE = 500

export const searchQuerySchema = z.object({
  query: z.string().trim().min(1, 'La recherche est vide').max(200),
  type: z.enum(['all', 'movie', 'tv']).default('all'),
  page: z.coerce.number().int().min(1).max(TMDB_MAX_PAGE).default(1),
})

export type SearchQuery = z.infer<typeof searchQuerySchema>
