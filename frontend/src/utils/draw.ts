import type { WatchlistPick } from '@shared/types/watchlist.d.ts'

export const DRAW_TYPES = [
  { value: 'all', label: 'Films et séries' },
  { value: 'movie', label: 'Films' },
  { value: 'tv', label: 'Séries' },
] as const

export const DURATIONS = [
  { value: 0, label: 'Toutes les durées' },
  { value: 60, label: '1 h au plus' },
  { value: 105, label: '1 h 45 au plus' },
  { value: 135, label: '2 h 15 au plus' },
]

export interface DrawFilters {
  type: (typeof DRAW_TYPES)[number]['value']
  // In minutes, 0 for any
  duration: number
  // Empty for any
  genre: string
}

// Only what can be watched tonight: a title not out yet is never drawn
export const getCandidates = (
  picks: WatchlistPick[],
  { type, duration, genre }: DrawFilters,
): WatchlistPick[] =>
  picks.filter(
    (pick) =>
      pick.released &&
      (type === 'all' || pick.mediaType === type) &&
      (!duration || (pick.runtime !== null && pick.runtime <= duration)) &&
      (!genre || pick.genres.includes(genre)),
  )
