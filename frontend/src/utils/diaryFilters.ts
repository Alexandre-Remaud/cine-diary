import type { DiaryEntry } from '@shared/types/diary.d.ts'
import { formatMonth } from '@/utils/date'

export const TYPES = [
  { value: 'all', label: 'Tout' },
  { value: 'movie', label: 'Films' },
  { value: 'tv', label: 'Séries' },
] as const

// The abandoned shows are not in the diary itself, but this is where the user looks for them
export const DIARY_TYPES = [...TYPES, { value: 'abandoned', label: 'Séries abandonnées' }] as const

export const RATINGS = [
  { value: 'all', label: 'Toutes les notes' },
  { value: '8', label: '8 et plus' },
  { value: '6', label: '6 et plus' },
  { value: 'none', label: 'Sans note' },
] as const

export const SORTS = [
  { value: 'recent', label: 'Plus récents' },
  { value: 'oldest', label: 'Plus anciens' },
  { value: 'rating', label: 'Mieux notés' },
  { value: 'title', label: 'Titre' },
] as const

export interface DiaryFilters {
  type: (typeof TYPES)[number]['value']
  rating: (typeof RATINGS)[number]['value']
  sort: (typeof SORTS)[number]['value']
  text: string
}

export interface DiaryGroup {
  heading: string | null
  entries: DiaryEntry[]
}

const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()

const matchesRating = ({ rating }: DiaryEntry, filter: DiaryFilters['rating']) => {
  if (filter === 'all') return true
  return filter === 'none' ? rating === null : rating !== null && rating >= Number(filter)
}

export const filterByTitle = <T extends Pick<DiaryEntry, 'mediaType' | 'title'>>(
  entries: T[],
  { type, text }: Pick<DiaryFilters, 'type' | 'text'>,
): T[] => {
  const search = normalize(text)
  return entries.filter(
    (entry) =>
      (type === 'all' || entry.mediaType === type) && normalize(entry.title).includes(search),
  )
}

export const filterEntries = (
  entries: DiaryEntry[],
  { type, rating, text }: Omit<DiaryFilters, 'sort'>,
): DiaryEntry[] =>
  filterByTitle(entries, { type, text }).filter((entry) => matchesRating(entry, rating))

export const compareTitles = (a: { title: string }, b: { title: string }) =>
  a.title.localeCompare(b.title, 'fr', { numeric: true })

// The entries come with the latest viewing first and the unknown dates last. Sorting is stable, so
// that order remains between equal entries.
const sortEntries = (entries: DiaryEntry[], sort: DiaryFilters['sort']): DiaryEntry[] => {
  switch (sort) {
    case 'recent':
      return entries
    case 'oldest':
      return [
        ...entries.filter(({ lastWatchedAt }) => lastWatchedAt).reverse(),
        ...entries.filter(({ lastWatchedAt }) => !lastWatchedAt),
      ]
    case 'rating':
      return [...entries].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
    case 'title':
      return [...entries].sort(
        (a, b) => compareTitles(a, b) || (a.seasonNumber ?? -1) - (b.seasonNumber ?? -1),
      )
  }
}

const getHeading = (
  { lastWatchedAt, rating }: DiaryEntry,
  sort: DiaryFilters['sort'],
): string | null => {
  if (sort === 'title') return null
  if (sort === 'rating') return rating === null ? 'Sans note' : `${rating} / 10`
  return lastWatchedAt ? formatMonth(lastWatchedAt) : 'Date inconnue'
}

export const groupEntries = (entries: DiaryEntry[], sort: DiaryFilters['sort']): DiaryGroup[] => {
  const groups = new Map<string | null, DiaryEntry[]>()
  for (const entry of sortEntries(entries, sort)) {
    const heading = getHeading(entry, sort)
    groups.set(heading, [...(groups.get(heading) ?? []), entry])
  }
  return [...groups].map(([heading, group]) => ({ heading, entries: group }))
}
