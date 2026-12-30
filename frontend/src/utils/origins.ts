import type { TmdbOrigin } from '@shared/types/tmdb.d.ts'

export const ORIGINS: { value: TmdbOrigin; name: string; countries: string }[] = [
  {
    value: 'anglophone',
    name: 'Anglophone',
    countries: 'États-Unis, Royaume-Uni, Canada, Australie…',
  },
  { value: 'europe', name: 'Europe', countries: 'France, Royaume-Uni, Espagne, Allemagne…' },
  { value: 'asia', name: 'Asie', countries: 'Japon, Corée du Sud, Chine, Inde…' },
]
