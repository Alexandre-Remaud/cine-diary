import type { WatchlistEntry } from '@shared/types/watchlist.d.ts'
import { compareTitles } from '@/utils/diaryFilters'

export const WATCHLIST_SORTS = [
  { value: 'recent', label: 'Ajoutés en dernier' },
  { value: 'oldest', label: 'Ajoutés en premier' },
  { value: 'title', label: 'Titre' },
] as const

// The entries come with the latest added first
export const sortWatchlist = (
  entries: WatchlistEntry[],
  sort: (typeof WATCHLIST_SORTS)[number]['value'],
): WatchlistEntry[] => {
  if (sort === 'recent') return entries
  return sort === 'oldest' ? [...entries].reverse() : [...entries].sort(compareTitles)
}
