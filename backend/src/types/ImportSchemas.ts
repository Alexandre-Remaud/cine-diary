import { z } from 'zod'
import { diaryDatesSchema, diaryEntrySchema, viewingDate } from '@shared-types/DiarySchemas'
import { progressEntrySchema } from '@shared-types/ProgressSchemas'
import { watchlistEntrySchema } from '@shared-types/WatchlistSchemas'

// The page sends a large export in several requests
export const MATCH_MAX_TITLES = 20
export const IMPORT_MAX_ENTRIES = 100

const mediaType = z.enum(['movie', 'tv'])
const tmdbId = z.number().int().positive()
const pastDate = viewingDate.unwrap()

export const importMatchSchema = z.object({
  titles: z
    .array(
      z.object({
        mediaType,
        tmdbId: tmdbId.nullable(),
        title: z.string().trim().min(1).max(500),
        year: z.number().int().min(1800).max(3000).nullable(),
      }),
    )
    .max(MATCH_MAX_TITLES),
})

const importedDiaryEntry = z
  .object({ mediaType, tmdbId, seasonNumber: z.number().int().min(0).nullable() })
  .refine(({ mediaType, seasonNumber }) => mediaType === 'tv' || seasonNumber === null, {
    message: 'Un film n’a pas de saison',
  })
  .and(diaryEntrySchema)
  .and(diaryDatesSchema)

export const importSchema = z.object({
  progress: z
    .array(progressEntrySchema.extend({ tmdbId, updatedAt: pastDate, abandoned: z.boolean() }))
    .max(IMPORT_MAX_ENTRIES),
  diary: z.array(importedDiaryEntry).max(IMPORT_MAX_ENTRIES),
  watchlist: z
    .array(watchlistEntrySchema.extend({ mediaType, tmdbId, addedAt: pastDate }))
    .max(IMPORT_MAX_ENTRIES),
})

export type ImportInput = z.infer<typeof importSchema>
