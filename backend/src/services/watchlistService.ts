import { and, desc, eq } from 'drizzle-orm'
import { db } from '@db/client'
import { watchlistEntries } from '@db/schema'
import { WatchlistEntryInput, WatchlistParams } from '@shared-types/WatchlistSchemas'
import type { WatchlistEntry } from '@shared/types/watchlist.d.ts'

export const getWatchlist = (userId: number): WatchlistEntry[] =>
  db
    .select()
    .from(watchlistEntries)
    .where(eq(watchlistEntries.userId, userId))
    .orderBy(desc(watchlistEntries.addedAt))
    .all()
    .map(toPublicEntry)

export const addToWatchlist = (
  userId: number,
  media: WatchlistParams,
  input: WatchlistEntryInput,
): WatchlistEntry => {
  const entry = db
    .insert(watchlistEntries)
    .values({ userId, ...media, ...input, addedAt: new Date() })
    .onConflictDoUpdate({
      target: [watchlistEntries.userId, watchlistEntries.mediaType, watchlistEntries.tmdbId],
      set: input,
    })
    .returning()
    .get()
  return toPublicEntry(entry)
}

// Does nothing when the title is not in the list: most watched titles never were
export const removeFromWatchlist = (
  userId: number,
  { mediaType, tmdbId }: WatchlistParams,
): void => {
  db.delete(watchlistEntries)
    .where(
      and(
        eq(watchlistEntries.userId, userId),
        eq(watchlistEntries.mediaType, mediaType),
        eq(watchlistEntries.tmdbId, tmdbId),
      ),
    )
    .run()
}

function toPublicEntry(entry: typeof watchlistEntries.$inferSelect): WatchlistEntry {
  return {
    mediaType: entry.mediaType,
    tmdbId: entry.tmdbId,
    title: entry.title,
    posterPath: entry.posterPath,
    addedAt: entry.addedAt.toISOString(),
  }
}
