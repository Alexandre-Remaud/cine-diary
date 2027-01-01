import type { DiaryDates } from '@shared/types/diary.d.ts'
import type { ImportBatch, ImportMatch } from '@shared/types/import.d.ts'
import { isWatched, type ImportTitle, type Viewing } from '@/utils/import/titles'

// A show left for longer than this is not in progress any more
const STALE_AFTER_MS = 365 * 24 * 60 * 60 * 1000
const COMMENT_MAX_LENGTH = 2000

export interface LeftOut {
  title: string
  year: number | null
  reason: 'unknown' | 'specials' | 'rating'
}

const toDates = (viewings: Viewing[]): DiaryDates => {
  const known = viewings.filter((viewing) => viewing !== null).sort()
  const isFirstKnown = known.length === viewings.length
  return {
    firstWatchedAt: (isFirstKnown && known[0]) || null,
    lastWatchedAt: known[known.length - 1] ?? null,
  }
}

// What to add for each title found on TMDB, and what could not be kept
export function toEntries(titles: { title: ImportTitle; match: ImportMatch | null }[]) {
  const batch: ImportBatch = { progress: [], diary: [], watchlist: [] }
  const leftOut: LeftOut[] = []

  for (const { title, match } of titles) {
    const leaveOut = (reason: LeftOut['reason']) =>
      leftOut.push({ title: title.title, year: title.year, reason })
    if (!match) {
      leaveOut('unknown')
      continue
    }
    const { mediaType, tmdbId, posterPath } = match
    const media = { mediaType, tmdbId, title: match.title, posterPath }
    if (title.listedAt) batch.watchlist.push({ ...media, addedAt: title.listedAt })
    if (!isWatched(title)) continue

    const whole = {
      ...media,
      seasonNumber: null,
      rating: title.rating,
      comment: title.comment?.slice(0, COMMENT_MAX_LENGTH).trim() || null,
    }
    if (title.seasons.size) addShow(whole, title, match, batch, leaveOut)
    else batch.diary.push({ ...whole, ...toDates(title.viewings) })
  }
  return { batch, leftOut }
}

// Trakt knows each episode watched. Here, a show is either watched whole, or by season with the last
// episode watched, all the previous ones being counted as watched.
function addShow(
  whole: Omit<ImportBatch['diary'][number], keyof DiaryDates>,
  { seasons }: ImportTitle,
  match: ImportMatch,
  { diary, progress }: ImportBatch,
  leaveOut: (reason: LeftOut['reason']) => void,
) {
  const getEpisodeCount = (number: number) =>
    match.seasons.find(({ seasonNumber }) => seasonNumber === number)?.episodeCount || Infinity
  const numbers = [...seasons.keys()].sort((a, b) => a - b)
  // Without any of its episodes, a season that was rated was watched too
  const isComplete = (number: number) => {
    const season = seasons.get(number)
    return !!season && (!season.episodes.size || season.episodes.size >= getEpisodeCount(number))
  }

  const aired = match.seasons.filter(
    (season) => season.seasonNumber > 0 && season.episodeCount > 0 && season.aired,
  )
  const isFinished = aired.length > 0 && aired.every((season) => isComplete(season.seasonNumber))
  const getViewings = (number: number) => [...seasons.get(number)!.episodes.values()].flat()
  const lastNumber = numbers[numbers.length - 1]!
  const viewings = numbers.filter((number) => number > 0 || lastNumber === 0).flatMap(getViewings)

  if (isFinished) diary.push({ ...whole, ...toDates(viewings) })
  let isRatingLost = !isFinished && whole.rating !== null
  for (const number of numbers) {
    const { rating } = seasons.get(number)!
    if (!isComplete(number)) isRatingLost ||= rating !== null
    // Within a finished show, only the seasons that say something more
    else if (!isFinished || rating !== null)
      diary.push({
        ...whole,
        seasonNumber: number,
        posterPath:
          match.seasons.find(({ seasonNumber }) => seasonNumber === number)?.posterPath ??
          whole.posterPath,
        rating,
        comment: null,
        ...toDates(getViewings(number)),
      })
  }
  if (isRatingLost) leaveOut('rating')

  // The special episodes come in no particular order, so none can be the last one watched
  if (lastNumber === 0) {
    if (!isComplete(0)) leaveOut('specials')
    return
  }
  const lastWatchedAt = toDates(viewings).lastWatchedAt
  const isStale = !lastWatchedAt || Date.parse(lastWatchedAt) < Date.now() - STALE_AFTER_MS
  // Each show in progress is looked up on TMDB at every visit: not the ones finished long ago
  if (isFinished && isStale) return
  const episodes = [...seasons.get(lastNumber)!.episodes.keys()]
  progress.push({
    tmdbId: whole.tmdbId,
    title: whole.title,
    posterPath: whole.posterPath,
    seasonNumber: lastNumber,
    episodeNumber: episodes.length ? Math.max(...episodes) : null,
    updatedAt: lastWatchedAt ?? new Date().toISOString(),
    abandoned: isStale,
  })
}
