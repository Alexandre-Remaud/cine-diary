import { createTitle, type ImportSeason, type ImportTitle, type Viewing } from './titles'

interface TraktMedia {
  title?: string | null
  year?: number | null
  ids?: { trakt?: number; tmdb?: number | null }
}

// What the files of an export have in common: an item, its type, and what the user did with it
interface TraktItem {
  type?: string
  movie?: TraktMedia
  show?: TraktMedia
  season?: { number: number }
  episode?: { season: number; number: number }
  watched_at?: string | null
  rated_at?: string
  rating?: number
  listed_at?: string
}

const isWatchlist = (path: string) => /^(lists-)?watchlist\b/.test(path.split('/').pop()!)

// Trakt writes 1970 for the unknown dates
const toDate = (value: string | null | undefined): Viewing => {
  const time = Date.parse(value ?? '')
  return time > Date.UTC(1970, 0, 2) && time <= Date.now() ? new Date(time).toISOString() : null
}

const parseItems = (text: string): TraktItem[] => {
  try {
    const items: unknown = JSON.parse(text)
    return Array.isArray(items) ? items.filter((item) => item && typeof item === 'object') : []
  } catch {
    return []
  }
}

// The files are told apart by what they hold rather than by their names, as the long ones are
// split: only the watchlist looks like any other list.
export function parseTrakt(files: { path: string; text: string }[]): ImportTitle[] {
  const titles = new Map<string, ImportTitle>()

  const getTitle = ({ movie, show }: TraktItem): ImportTitle | undefined => {
    const media = movie ?? show
    if (!media?.title) return
    const mediaType = movie ? 'movie' : 'tv'
    const tmdbId = media.ids?.tmdb || null
    const key = `${mediaType}-${media.ids?.trakt ?? tmdbId ?? `${media.title}|${media.year}`}`
    const title =
      titles.get(key) ??
      createTitle({ mediaType, tmdbId, title: media.title, year: media.year || null })
    titles.set(key, title)
    return title
  }
  const getSeason = ({ seasons }: ImportTitle, number: number): ImportSeason => {
    const season = seasons.get(number) ?? { episodes: new Map(), rating: null }
    seasons.set(number, season)
    return season
  }

  for (const { path, text } of files) {
    const isListed = isWatchlist(path)
    for (const item of parseItems(text)) {
      const { episode, season } = item
      if (item.watched_at !== undefined && (item.movie || episode)) {
        const title = getTitle(item)
        if (!title) continue
        const viewing = toDate(item.watched_at)
        if (!episode) title.viewings.push(viewing)
        else {
          const { episodes } = getSeason(title, episode.season)
          episodes.set(episode.number, [...(episodes.get(episode.number) ?? []), viewing])
        }
      } else if (item.rated_at && item.rating) {
        // Episodes are not rated here
        if (item.type === 'episode' || episode) continue
        const title = getTitle(item)
        if (!title) continue
        if (season) getSeason(title, season.number).rating = item.rating
        else title.rating = item.rating
      } else if (isListed && item.listed_at) {
        const title = getTitle(item)
        if (title) title.listedAt ??= toDate(item.listed_at) ?? new Date().toISOString()
      }
    }
  }
  return [...titles.values()]
}
