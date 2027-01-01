import { eq } from 'drizzle-orm'
import { db } from '@db/client'
import { diaryEntries, users } from '@db/schema'
import { findShare } from '@services/recapShareService'
import { getTitleDetails, TitleDetails } from '@services/titleDetailsService'
import AppError from '@utils/AppError'
import type { Recap, RecapTitle } from '@shared/types/recap.d.ts'

const MAX_GENRES = 6
const MAX_BEST = 5
// As for the suggestions of the home page
const BEST_MIN_RATING = 7

type Entry = typeof diaryEntries.$inferSelect
// An entry with its viewings of the year, one or two of them
type Watched = Entry & { viewings: Date[] }

// The server runs in UTC, its users do not: a film of New Year's Eve must stay in its year
const calendar = new Intl.DateTimeFormat('en', {
  timeZone: 'Europe/Paris',
  year: 'numeric',
  month: 'numeric',
})
const toMonth = (date: Date) => {
  const parts = calendar.formatToParts(date)
  const read = (type: string) => Number(parts.find((part) => part.type === type)?.value)
  return { year: read('year'), month: read('month') }
}

const isRewatched = ({ firstWatchedAt, lastWatchedAt }: Entry) =>
  firstWatchedAt?.getTime() !== lastWatchedAt?.getTime()

const getKey = ({ mediaType, tmdbId }: Pick<Entry, 'mediaType' | 'tmdbId'>) =>
  `${mediaType}-${tmdbId}`

export const getRecap = async (userId: number, year: number): Promise<Recap> => {
  const user = db.select({ nickname: users.nickname }).from(users).where(eq(users.id, userId)).get()
  const entries = db.select().from(diaryEntries).where(eq(diaryEntries.userId, userId)).all()
  const isInYear = (date: Date) => toMonth(date).year === year

  const watched: Watched[] = entries
    .map((entry) => ({ ...entry, viewings: getViewings(entry).filter(isInYear) }))
    .filter(({ viewings }) => viewings.length)
  const shows = watched.filter(({ mediaType }) => mediaType === 'tv')
  const movies = watched.filter(({ mediaType }) => mediaType === 'movie')
  const ratings = watched.map(({ rating }) => rating).filter((rating) => rating !== null)

  const months = Array<number>(12).fill(0)
  for (const date of watched.flatMap(({ viewings }) => viewings)) months[toMonth(date).month - 1]++

  const details = await readDetails(watched)
  const lengths = watched.map((entry) => getMinutes(entry, entries, details.get(getKey(entry))))

  return {
    year,
    nickname: user?.nickname ?? null,
    movies: movies.length,
    shows: new Set(shows.map(({ tmdbId }) => tmdbId)).size,
    rewatched: watched.filter(
      (entry) => isRewatched(entry) && entry.lastWatchedAt && isInYear(entry.lastWatchedAt),
    ).length,
    averageRating: ratings.length
      ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length
      : null,
    minutes: lengths.reduce<number>((sum, minutes) => sum + (minutes ?? 0), 0),
    unknownLengths: lengths.filter((minutes) => minutes === null).length,
    months,
    genres: countGenres([...details.values()]),
    bestMovies: getBest(movies),
    bestShows: getBest(shows),
  }
}

export const getSharedRecap = async (token: string): Promise<Recap> => {
  const share = findShare(token)
  if (!share) throw new AppError('Ce bilan n’est pas partagé', 404)
  const recap = await getRecap(share.userId, share.year)
  // Reading the titles takes a while: the author may have changed their mind meanwhile
  if (!findShare(token)) throw new AppError('Ce bilan n’est pas partagé', 404)
  return recap
}

// Only the first and the last viewings are known, whatever happened in between
function getViewings(entry: Entry): Date[] {
  const dates = isRewatched(entry)
    ? [entry.firstWatchedAt, entry.lastWatchedAt]
    : [entry.lastWatchedAt]
  return dates.filter((date) => date !== null)
}

// Each title once, however many of its seasons were watched
async function readDetails(watched: Watched[]): Promise<Map<string, TitleDetails>> {
  const titles = new Map<string, Parameters<typeof getTitleDetails>[0][number]>()
  for (const { mediaType, tmdbId, viewings } of watched) {
    const key = getKey({ mediaType, tmdbId })
    const dates = [...viewings, titles.get(key)?.lastViewing].filter((date) => date !== undefined)
    const lastViewing = new Date(Math.max(...dates.map((date) => date.getTime())))
    titles.set(key, { mediaType, tmdbId, lastViewing })
  }
  const details = await getTitleDetails([...titles.values()])
  return new Map(
    [...titles.keys()].flatMap((key, index) => {
      const found = details[index]
      return found ? [[key, found] as const] : []
    }),
  )
}

// What an entry adds to the time of the year, null when its length is unknown
function getMinutes(
  { tmdbId, mediaType, seasonNumber, viewings }: Watched,
  entries: Entry[],
  details: TitleDetails | undefined,
): number | null {
  if (!details) return null
  if (mediaType === 'movie') return details.runtime && details.runtime * viewings.length
  if (seasonNumber !== null) {
    const season = details.seasons.find(({ number }) => number === seasonNumber)
    return season?.minutes ? season.minutes * viewings.length : null
  }

  // A whole show is often added once its last season is: the seasons with their own entry, and
  // maybe another year, are left to it
  const own = entries
    .filter((entry) => entry.mediaType === 'tv' && entry.tmdbId === tmdbId)
    .map((entry) => entry.seasonNumber)
  const seasons = details.seasons.filter(({ number }) => number > 0)
  const counted = viewings.flatMap((date) => {
    const day = date.toISOString().slice(0, 10)
    return seasons.filter(
      ({ number, airDate }) => !own.includes(number) && airDate && airDate <= day,
    )
  })
  if (!seasons.length || counted.some(({ minutes }) => minutes === null)) return null
  return counted.reduce((sum, { minutes }) => sum + (minutes ?? 0), 0)
}

function countGenres(details: TitleDetails[]): Recap['genres'] {
  const counts = new Map<string, number>()
  for (const name of details.flatMap(({ genres }) => genres)) {
    counts.set(name, (counts.get(name) ?? 0) + 1)
  }
  return [...counts]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'fr'))
    .slice(0, MAX_GENRES)
}

// A show appears once, by its best season or as a whole
function getBest(watched: Watched[]): RecapTitle[] {
  const sorted = watched
    .filter(({ rating }) => rating !== null && rating >= BEST_MIN_RATING)
    .sort(
      (a, b) =>
        (b.rating ?? 0) - (a.rating ?? 0) ||
        // The whole show before its seasons, then the latest viewing
        Number(a.seasonNumber !== null) - Number(b.seasonNumber !== null) ||
        (b.lastWatchedAt?.getTime() ?? 0) - (a.lastWatchedAt?.getTime() ?? 0),
    )
  const unique = sorted.filter(
    ({ tmdbId }, index) => sorted.findIndex((entry) => entry.tmdbId === tmdbId) === index,
  )
  // Named one by one: this is public once shared, and the comments must never follow
  return unique
    .slice(0, MAX_BEST)
    .map(({ mediaType, tmdbId, seasonNumber, title, posterPath, rating }) => ({
      mediaType,
      tmdbId,
      seasonNumber,
      title,
      posterPath,
      rating,
    }))
}
