import { describe, expect, it } from 'vitest'
import type { DiaryEntry } from '@shared/types/diary.d.ts'
import type { TmdbMedia } from '@shared/types/tmdb.d.ts'
import type { WatchlistPick } from '@shared/types/watchlist.d.ts'
import { getCandidates } from '../draw'
import { mergeSuggestions, pickSeeds } from '../suggestions'

const entry = (tmdbId: number, rating: number | null) =>
  ({ mediaType: 'tv', tmdbId, rating }) as DiaryEntry
const movie = (id: number) => ({ id, title: `Movie ${id}` }) as TmdbMedia

describe('suggestions', () => {
  it('starts from the three best rated titles, a show counting once', () => {
    const entries = [entry(1, 7), entry(2, 6), entry(3, 10), entry(3, 9), entry(4, null)]
    expect(pickSeeds([...entries, entry(5, 8), entry(6, 7)]).map((e) => e.tmdbId)).toEqual([
      3, 5, 1,
    ])
    expect(pickSeeds([entry(2, 6)])).toEqual([])
    const liked = { ...entry(4, 9), mediaType: 'tv' as const }
    expect(pickSeeds([liked])).toHaveLength(1)
    expect(pickSeeds([liked], [4])).toEqual([])
  })

  it('takes from each list in turn, without what is already known', () => {
    const lists = [
      [movie(1), movie(2)],
      [movie(3), movie(1), movie(4)],
    ]
    const merged = mergeSuggestions(lists, new Set(['movie-2']))
    expect(merged.map(({ id }) => id)).toEqual([1, 3, 4])
  })
})

describe('getCandidates', () => {
  const pick = (tmdbId: number, values: Partial<WatchlistPick>) =>
    ({
      tmdbId,
      mediaType: 'movie',
      genres: [],
      runtime: 90,
      released: true,
      ...values,
    }) as WatchlistPick
  const picks = [
    pick(1, { genres: ['Drame'] }),
    pick(2, { runtime: 150 }),
    pick(3, { released: false }),
    pick(4, { runtime: null, mediaType: 'tv' }),
  ]
  const ids = (filters: object) =>
    getCandidates(picks, { type: 'all', duration: 0, genre: '', ...filters }).map((p) => p.tmdbId)

  it('keeps the released titles that match', () => {
    expect(ids({})).toEqual([1, 2, 4])
    expect(ids({ duration: 105 })).toEqual([1])
    expect(ids({ genre: 'Drame' })).toEqual([1])
    expect(ids({ type: 'tv' })).toEqual([4])
  })
})
