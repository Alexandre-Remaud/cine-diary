import { describe, expect, it } from 'vitest'
import type { WatchlistEntry } from '@shared/types/watchlist.d.ts'
import { filterByTitle } from '../diaryFilters'
import { sortWatchlist } from '../watchlistFilters'

const entries = [
  { mediaType: 'movie', title: 'Rocky 10' },
  { mediaType: 'tv', title: 'Élite' },
  { mediaType: 'movie', title: 'Rocky 2' },
] as WatchlistEntry[]
const titles = (list: WatchlistEntry[]) => list.map(({ title }) => title)

describe('watchlist filters', () => {
  it('sorts without changing the list of the store', () => {
    expect(titles(sortWatchlist(entries, 'recent'))).toEqual(['Rocky 10', 'Élite', 'Rocky 2'])
    expect(titles(sortWatchlist(entries, 'oldest'))).toEqual(['Rocky 2', 'Élite', 'Rocky 10'])
    expect(titles(sortWatchlist(entries, 'title'))).toEqual(['Élite', 'Rocky 2', 'Rocky 10'])
    expect(titles(entries)).toEqual(['Rocky 10', 'Élite', 'Rocky 2'])
  })

  it('finds a title whatever the accents and the case', () => {
    expect(titles(filterByTitle(entries, { type: 'all', text: ' elite' }))).toEqual(['Élite'])
    expect(titles(filterByTitle(entries, { type: 'tv', text: 'rocky' }))).toEqual([])
  })
})
