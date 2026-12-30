import { beforeEach, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import type { ProgressEntry } from '@shared/types/progress.d.ts'
import type { WatchlistEntry } from '@shared/types/watchlist.d.ts'
import { useProgressStore } from '../progressStore'
import { useWatchlistStore } from '../watchlistStore'

beforeEach(() => setActivePinia(createPinia()))

it.each([
  ['nothing watched', [], 2],
  ['an episode ticked', [{ seasonNumber: 1, episodeNumber: 1 }], 1],
  ['back before the first episode', [{ seasonNumber: 1, episodeNumber: 0 }], 2],
  ['a whole season watched', [{ seasonNumber: 1, episodeNumber: null }], 2],
])('only hides the shows started: %s', (_, progress, count) => {
  // A movie and a show can have the same id on TMDB
  const entries = [
    { mediaType: 'movie', tmdbId: 7 },
    { mediaType: 'tv', tmdbId: 7 },
  ] as WatchlistEntry[]
  const store = useWatchlistStore()
  store.entries = entries
  useProgressStore().entries = progress.map((entry) => ({ ...entry, tmdbId: 7 }) as ProgressEntry)
  expect(store.toWatch).toHaveLength(count)
  expect(store.entries).toEqual(entries)
})
