import { z } from 'zod'

export const diaryParamsSchema = z
  .object({
    mediaType: z.enum(['movie', 'tv']),
    tmdbId: z.coerce.number().int().positive(),
    seasonNumber: z.coerce
      .number()
      .int()
      .min(0)
      .optional()
      .transform((value) => value ?? null),
  })
  .refine(({ mediaType, seasonNumber }) => mediaType === 'tv' || seasonNumber === null, {
    message: 'Un film n’a pas de saison',
  })

// A rating or a comment left out is not changed, unlike a null one
export const diaryEntrySchema = z.object({
  title: z.string().trim().min(1, 'Le titre est requis').max(500),
  posterPath: z
    .string()
    .regex(/^\/[\w-]+\.\w+$/, 'Affiche invalide')
    .nullish()
    .transform((value) => value ?? null),
  rating: z
    .number()
    .int()
    .min(1, 'La note doit être comprise entre 1 et 10')
    .max(10, 'La note doit être comprise entre 1 et 10')
    .nullish(),
  comment: z
    .string()
    .trim()
    .max(2000, 'Le commentaire ne doit pas dépasser 2000 caractères')
    .nullish()
    .transform((value) => (value === undefined ? undefined : value || null)),
})

export type DiaryParams = z.infer<typeof diaryParamsSchema>
export type DiaryEntryInput = z.infer<typeof diaryEntrySchema>
