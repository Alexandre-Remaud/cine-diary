import { and, desc, eq } from 'drizzle-orm'
import { db } from '@db/client'
import { watchlistEntries } from '@db/schema'
import { getDetails } from '@services/tmdbService'
import type { TmdbMovie, TmdbTvShow } from '@shared/types/tmdb.d.ts'
import type { WatchlistPick } from '@shared/types/watchlist.d.ts'

const DAY_MS = 24 * 60 * 60 * 1000
// TMDB forbids keeping its data for more than 6 months
const DETAILS_TTL_MS = 150 * DAY_MS
// A title not out yet changes more often
const UPCOMING_TTL_MS = 7 * DAY_MS
const SIMULTANEOUS_REQUESTS = 5

type Row = typeof watchlistEntries.$inferSelect

const today = () => new Date().toISOString().slice(0, 10)
const isReleased = ({ releaseDate }: Row) => !!releaseDate && releaseDate <= today()

const isStale = (row: Row) =>
  !row.detailsAt ||
  Date.now() - row.detailsAt.getTime() > (isReleased(row) ? DETAILS_TTL_MS : UPCOMING_TTL_MS)

// Asks TMDB only for the titles never read, or read long ago
export const getWatchlistPicks = async (userId: number): Promise<WatchlistPick[]> => {
  const rows = db
    .select()
    .from(watchlistEntries)
    .where(eq(watchlistEntries.userId, userId))
    .orderBy(desc(watchlistEntries.addedAt))
    .all()

  const stale = rows.filter(isStale)
  for (let start = 0; start < stale.length; start += SIMULTANEOUS_REQUESTS) {
    await Promise.all(stale.slice(start, start + SIMULTANEOUS_REQUESTS).map(refresh))
  }
  return rows.map(toPick)
}

// Changes the row given, and the stored one
async function refresh(row: Row): Promise<void> {
  try {
    const media = await getDetails({ type: row.mediaType, id: row.tmdbId })
    const movie = media as TmdbMovie
    const show = media as TmdbTvShow
    const details = {
      runtime:
        (row.mediaType === 'movie'
          ? movie.runtime
          : show.episode_run_time?.[0] || show.last_episode_to_air?.runtime) || null,
      genres: media.genres?.map(({ name }) => name) ?? [],
      releaseDate: (row.mediaType === 'movie' ? movie.release_date : show.first_air_date) || null,
      detailsAt: new Date(),
    }
    db.update(watchlistEntries)
      .set(details)
      .where(and(eq(watchlistEntries.userId, row.userId), eq(watchlistEntries.id, row.id)))
      .run()
    Object.assign(row, details)
  } catch {
    // Already logged by the TMDB service. One missing title must not hide the others.
  }
}

function toPick(row: Row): WatchlistPick {
  return {
    mediaType: row.mediaType,
    tmdbId: row.tmdbId,
    title: row.title,
    posterPath: row.posterPath,
    addedAt: row.addedAt.toISOString(),
    runtime: row.runtime,
    genres: row.genres ?? [],
    released: isReleased(row),
  }
}
