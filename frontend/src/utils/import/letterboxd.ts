import { parseCsv } from '@/utils/import/csv'
import { createTitle, type ImportTitle } from '@/utils/import/titles'
import { fromDay, toDay } from '@/utils/date'

const FILES = ['watched', 'diary', 'ratings', 'reviews', 'watchlist'] as const
type LetterboxdFile = (typeof FILES)[number]

// The lists, the likes and the deleted entries have files of the same names, in their own folders
const IGNORED_FOLDERS = /(^|\/)(lists|likes|deleted|orphaned)\//

export const getLetterboxdFile = (path: string): LetterboxdFile | undefined =>
  IGNORED_FOLDERS.test(path)
    ? undefined
    : FILES.find((name) => path.split('/').pop() === `${name}.csv`)

const toDate = (day: string | undefined) =>
  day && /^\d{4}-\d{2}-\d{2}$/.test(day) && day >= '1900' && day <= toDay(new Date().toISOString())
    ? fromDay(day)
    : null

// From 0.5 to 5 stars
const toRating = (stars: string | undefined) => {
  const rating = Math.round(Number(stars) * 2)
  return rating >= 1 && rating <= 10 ? rating : null
}

// The reviews can hold some HTML
const toComment = (review: string) =>
  new DOMParser()
    .parseFromString(review.replace(/<br\s*\/?>/gi, '\n'), 'text/html')
    .body.textContent!.trim() || null

export function parseLetterboxd(files: Partial<Record<LetterboxdFile, string>>): ImportTitle[] {
  const titles = new Map<string, ImportTitle>()
  const read = (file: LetterboxdFile) =>
    parseCsv(files[file] ?? '').flatMap((row) => {
      if (!row.Name) return []
      // Not the address: the one of the diary is that of the viewing
      const key = `${row.Name}|${row.Year}`
      const title =
        titles.get(key) ??
        createTitle({
          mediaType: 'movie',
          tmdbId: null,
          title: row.Name,
          year: Number(row.Year) || null,
        })
      titles.set(key, title)
      return [{ row, title }]
    })

  const watched = [read('watched'), read('ratings')].flat()
  // The oldest first, so that the latest rating and review win
  const viewings = [read('diary'), read('reviews')]
    .flat()
    .sort((a, b) => (a.row.Date ?? '').localeCompare(b.row.Date ?? ''))

  const firstViewings = new Map<ImportTitle, { date: string; rewatch: boolean }>()
  for (const { row, title } of viewings) {
    title.rating = toRating(row.Rating) ?? title.rating
    if (row.Review) title.comment = toComment(row.Review) ?? title.comment
    const date = toDate(row['Watched Date'])
    if (!date) continue
    // A review is also in the diary
    if (!title.viewings.includes(date)) title.viewings.push(date)
    const first = firstViewings.get(title)
    if (!first || date < first.date)
      firstViewings.set(title, { date, rewatch: row.Rewatch === 'Yes' })
  }
  // Seen again the first time it was written down: the real first viewing is unknown
  for (const [title, { rewatch }] of firstViewings) if (rewatch) title.viewings.push(null)

  // Their dates are those of the click, not of the viewing
  for (const { row, title } of [...watched, ...viewings]) {
    if (!title.viewings.length) title.viewings.push(null)
    // The current rating, unlike the ones of the diary
    if (row.Rating && !('Watched Date' in row)) title.rating = toRating(row.Rating)
  }
  for (const { row, title } of read('watchlist'))
    title.listedAt = toDate(row.Date) ?? new Date().toISOString()

  return [...titles.values()]
}
