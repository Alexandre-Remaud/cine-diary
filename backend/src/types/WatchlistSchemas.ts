import { z } from 'zod'
import { diaryEntrySchema } from '@shared-types/DiarySchemas'

export const watchlistParamsSchema = z.object({
  mediaType: z.enum(['movie', 'tv']),
  tmdbId: z.coerce.number().int().positive(),
})

export const watchlistEntrySchema = diaryEntrySchema.pick({ title: true, posterPath: true })

export type WatchlistParams = z.infer<typeof watchlistParamsSchema>
export type WatchlistEntryInput = z.infer<typeof watchlistEntrySchema>
