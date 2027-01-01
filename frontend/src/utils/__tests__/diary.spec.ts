import { describe, expect, it } from 'vitest'
import type { DiaryEntry } from '@shared/types/diary.d.ts'
import { filterEntries, groupEntries, type DiaryFilters } from '../diaryFilters'
import { countByMonth, countByRating, getRecapYear, getSummary, getYears } from '../diaryStats'

const at = (day: string) => new Date(`${day}T20:00`).toISOString()
const entry = (title: string, last: string | null, more: Partial<DiaryEntry> = {}): DiaryEntry => ({
  mediaType: 'movie',
  tmdbId: 1,
  seasonNumber: null,
  title,
  posterPath: null,
  firstWatchedAt: last && at(last),
  lastWatchedAt: last && at(last),
  rating: null,
  comment: null,
  ...more,
})

// In the order of the API
const entries = [
  entry('Amélie', '2026-03-20', { rating: 9, firstWatchedAt: at('2001-05-01') }),
  entry('Dark', '2026-03-02', { mediaType: 'tv', tmdbId: 2, seasonNumber: 10, rating: 7 }),
  entry('Dark', '2025-12-31', { mediaType: 'tv', tmdbId: 2, seasonNumber: 2 }),
  entry('Zodiac', null, { rating: 9 }),
]
const all: DiaryFilters = { type: 'all', rating: 'all', sort: 'recent', text: '' }

describe('diary filters', () => {
  it.each([
    [{ type: 'tv' }, ['Dark', 'Dark']],
    [{ rating: '8' }, ['Amélie', 'Zodiac']],
    [{ rating: 'none' }, ['Dark']],
    [{ text: ' AMELIE ' }, ['Amélie']],
    [{ type: 'movie', text: 'dark' }, []],
  ] as [Partial<DiaryFilters>, string[]][])('filters with %o', (filters, titles) => {
    const kept = filterEntries(entries, { ...all, ...filters })
    expect(kept.map(({ title }) => title)).toEqual(titles)
  })

  it.each([
    ['recent', ['mars 2026: 2', 'décembre 2025: 1', 'Date inconnue: 1']],
    ['oldest', ['décembre 2025: 1', 'mars 2026: 2', 'Date inconnue: 1']],
    ['rating', ['9 / 10: 2', '7 / 10: 1', 'Sans note: 1']],
    ['title', ['null: 4']],
  ] as [DiaryFilters['sort'], string[]][])('groups by %s', (sort, groups) => {
    expect(
      groupEntries(entries, sort).map((group) => `${group.heading}: ${group.entries.length}`),
    ).toEqual(groups)
  })

  it('sorts the seasons of a show by number', () => {
    const [group] = groupEntries(entries, 'title')
    expect(group!.entries.map(({ seasonNumber }) => seasonNumber)).toEqual([null, 2, 10, null])
  })
})

describe('diary stats', () => {
  it('sums up the diary', () => {
    expect(getSummary(entries)).toEqual({
      movies: 2,
      shows: 1,
      seasons: 2,
      rewatched: 1,
      averageRating: 25 / 3,
    })
    expect(getSummary([]).averageRating).toBeNull()
  })

  it('counts the first and the last viewings, but not the unknown ones', () => {
    expect(countByMonth(entries, 2026)).toEqual([0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0])
    expect(countByMonth(entries, 2001)[4]).toBe(1)
    expect(getYears(entries)).toEqual(
      [...new Set([new Date().getFullYear(), 2026, 2025, 2001])].sort((a, b) => b - a),
    )
  })

  it('looks back at the previous year in January, if anything was watched', () => {
    expect(getRecapYear(entries, new Date(2027, 0, 1))).toBe(2026)
    expect(getRecapYear(entries, new Date(2027, 1, 1))).toBe(2027)
    expect(getRecapYear([], new Date(2027, 0, 1))).toBe(2027)
  })

  it('counts the ratings from 1 to 10', () => {
    expect(countByRating(entries)).toEqual([0, 0, 0, 0, 0, 0, 1, 0, 2, 0])
  })
})
