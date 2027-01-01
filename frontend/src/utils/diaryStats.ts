import type { DiaryEntry } from '@shared/types/diary.d.ts'

// Only the first and the last viewings are known, whatever happened in between
const getViewings = (entries: DiaryEntry[]): Date[] =>
  entries
    .flatMap(({ firstWatchedAt, lastWatchedAt }) =>
      firstWatchedAt === lastWatchedAt ? [lastWatchedAt] : [firstWatchedAt, lastWatchedAt],
    )
    .filter((date) => date !== null)
    .map((date) => new Date(date))

export const getSummary = (entries: DiaryEntry[]) => {
  const shows = entries.filter(({ mediaType }) => mediaType === 'tv')
  const ratings = entries.map(({ rating }) => rating).filter((rating) => rating !== null)
  return {
    movies: entries.length - shows.length,
    // A show counts once, however many of its seasons are in the diary
    shows: new Set(shows.map(({ tmdbId }) => tmdbId)).size,
    seasons: shows.filter(({ seasonNumber }) => seasonNumber !== null).length,
    rewatched: entries.filter((entry) => entry.firstWatchedAt !== entry.lastWatchedAt).length,
    averageRating: ratings.length
      ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length
      : null,
  }
}

// The latest first, always with the current one
export const getYears = (entries: DiaryEntry[]): number[] => {
  const years = new Set(getViewings(entries).map((date) => date.getFullYear()))
  return [...years.add(new Date().getFullYear())].sort((a, b) => b - a)
}

export const countByMonth = (entries: DiaryEntry[], year: number): number[] => {
  const counts = Array<number>(12).fill(0)
  for (const date of getViewings(entries)) {
    if (date.getFullYear() === year) counts[date.getMonth()]!++
  }
  return counts
}

// From 1 to 10
export const countByRating = (entries: DiaryEntry[]): number[] => {
  const counts = Array<number>(10).fill(0)
  for (const { rating } of entries) if (rating !== null) counts[rating - 1]!++
  return counts
}

export const formatAverage = (rating: number | null): string =>
  rating?.toLocaleString('fr-FR', { maximumFractionDigits: 1 }) ?? '—'

// The bars of a chart, from January to December
export const toMonthBars = (counts: number[], year: number) =>
  counts.map((value, month) => {
    const name = new Date(year, month).toLocaleDateString('fr-FR', { month: 'long' })
    return { label: name[0]!.toUpperCase(), name, value }
  })

// In January, people look back at the year that has just ended
export const getRecapYear = (entries: DiaryEntry[], today = new Date()): number => {
  const year = today.getFullYear()
  return today.getMonth() === 0 && getYears(entries).includes(year - 1) ? year - 1 : year
}
