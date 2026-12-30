import type { DiaryEntry } from '@shared/types/diary.d.ts'
import type { TmdbMedia } from '@shared/types/tmdb.d.ts'
import { getMediaKey } from '@/utils/media'

// From this rating on, a title tells what the user likes
export const LIKED_RATING = 7
const SEEDS = 3
const SUGGESTIONS = 20

// The best rated titles, the latest seen first between equal ratings. One per show, except the
// abandoned ones: a season may have been liked, but not enough to go on.
export const pickSeeds = (entries: DiaryEntry[], abandoned: number[] = []): DiaryEntry[] => {
  const liked = entries
    .filter(({ rating }) => rating !== null && rating >= LIKED_RATING)
    .filter(({ mediaType, tmdbId }) => mediaType === 'movie' || !abandoned.includes(tmdbId))
    .sort((a, b) => b.rating! - a.rating!)
  const titles = new Map<string, DiaryEntry>()
  for (const entry of liked) {
    const key = `${entry.mediaType}-${entry.tmdbId}`
    if (!titles.has(key)) titles.set(key, entry)
  }
  return [...titles.values()].slice(0, SEEDS)
}

// One from each list in turn, without the doubles nor the titles already known
export const mergeSuggestions = (lists: TmdbMedia[][], known: Set<string>): TmdbMedia[] => {
  const merged = new Map<string, TmdbMedia>()
  const longest = Math.max(0, ...lists.map((list) => list.length))
  for (let index = 0; index < longest; index++) {
    for (const media of lists.map((list) => list[index])) {
      if (media && !known.has(getMediaKey(media))) merged.set(getMediaKey(media), media)
    }
  }
  return [...merged.values()].slice(0, SUGGESTIONS)
}
