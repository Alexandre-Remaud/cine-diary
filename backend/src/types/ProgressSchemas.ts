import { z } from 'zod'
import { diaryEntrySchema } from '@shared-types/DiarySchemas'

export const progressParamsSchema = z.object({ tmdbId: z.coerce.number().int().positive() })

export const progressEntrySchema = diaryEntrySchema.pick({ title: true, posterPath: true }).extend({
  // The special episodes, in season 0, come in no particular order
  seasonNumber: z.number().int().min(1),
  episodeNumber: z.number().int().min(0).nullable(),
})

export type ProgressEntryInput = z.infer<typeof progressEntrySchema>
