import { findByTitle, getRecord } from '@services/tmdbService'
import AppError from '@utils/AppError'
import type { ImportMatch, ImportQuery } from '@shared/types/import.d.ts'
import type { TmdbMedia } from '@shared/types/tmdb.d.ts'

// Shared by everyone who imports at the same time, as TMDB limits the whole server
const MAX_SIMULTANEOUS = 4
let running = 0
const waiting: (() => void)[] = []

async function inTurn<T>(task: () => Promise<T>): Promise<T> {
  if (running < MAX_SIMULTANEOUS) running++
  else await new Promise<void>((resolve) => waiting.push(resolve))
  try {
    return await task()
  } finally {
    // The next one takes the same place
    const next = waiting.shift()
    if (next) next()
    else running--
  }
}

// In the order of the titles, null for the ones TMDB does not know
export const matchTitles = (titles: ImportQuery[]): Promise<(ImportMatch | null)[]> =>
  Promise.all(titles.map((title) => inTurn(() => matchTitle(title))))

async function matchTitle(query: ImportQuery): Promise<ImportMatch | null> {
  if (query.tmdbId) {
    const match = await getMatch(query.mediaType, query.tmdbId)
    if (match) return match
  }
  const found = await findTitle(query)
  return found && getMatch(found.mediaType, found.id)
}

async function getMatch(
  mediaType: ImportQuery['mediaType'],
  id: number,
): Promise<ImportMatch | null> {
  try {
    const media = await getRecord({ type: mediaType, id })
    const today = new Date().toISOString().slice(0, 10)
    return {
      mediaType,
      tmdbId: media.id,
      title: 'title' in media ? media.title : media.name,
      posterPath: media.poster_path,
      seasons: (('seasons' in media && media.seasons) || []).map((season) => ({
        seasonNumber: season.season_number,
        episodeCount: season.episode_count,
        aired: !!season.air_date && season.air_date <= today,
        posterPath: season.poster_path,
      })),
    }
  } catch (err) {
    // Removed from TMDB since the export. An outage must not pass for that.
    if (err instanceof AppError && err.statusCode === 404) return null
    throw err
  }
}

async function findTitle({ mediaType, title, year }: ImportQuery) {
  const search = async (type: ImportQuery['mediaType'], searchYear: number | null) => ({
    type,
    results: await findByTitle(type, title, searchYear),
  })

  const first = await search(mediaType, year)
  const match = findExact(first.results, title, year) ?? findOnly(first.results, year)
  if (match) return { mediaType, id: match.id }

  // The year of the export can be the one of another country
  const others = year ? [() => search(mediaType, null)] : []
  if (mediaType === 'movie') others.push(() => search('tv', year))
  for (const next of others) {
    const { type, results } = await next()
    const exact = findExact(results, title, year)
    if (exact) return { mediaType: type, id: exact.id }
  }
  return null
}

const normalize = (title: string): string =>
  title
    .normalize('NFD')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '') || title

const getNames = (media: TmdbMedia) =>
  'title' in media ? [media.title, media.original_title] : [media.name, media.original_name]

const getYear = (media: TmdbMedia) =>
  Number(('title' in media ? media.release_date : media.first_air_date)?.slice(0, 4)) || null

// The most popular one with this title, of the same year if possible, else of the one next to it
function findExact(results: TmdbMedia[], title: string, year: number | null) {
  const exact = results.filter((media) =>
    getNames(media).some((name) => name && normalize(name) === normalize(title)),
  )
  if (!year) return exact[0]
  return (
    exact.find((media) => getYear(media) === year) ??
    exact.find((media) => Math.abs((getYear(media) ?? 0) - year) === 1)
  )
}

// Under another title, only when there is no doubt
function findOnly(results: TmdbMedia[], year: number | null) {
  const sameYear = results.filter((media) => !year || getYear(media) === year)
  return sameYear.length === 1 ? sameYear[0] : undefined
}
