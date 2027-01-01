import { and, eq, isNull } from 'drizzle-orm'
import { db } from '@db/client'
import { diaryEntries, showProgress, watchlistEntries } from '@db/schema'
import { removeFromWatchlist } from '@services/watchlistService'
import type { ImportInput } from '@shared-types/ImportSchemas'
import type { DiaryMediaType } from '@shared/types/diary.d.ts'
import type { ImportResult } from '@shared/types/import.d.ts'

const isWatchedWhole = (userId: number, mediaType: DiaryMediaType, tmdbId: number) =>
  !!db
    .select({ id: diaryEntries.id })
    .from(diaryEntries)
    .where(
      and(
        eq(diaryEntries.userId, userId),
        eq(diaryEntries.mediaType, mediaType),
        eq(diaryEntries.tmdbId, tmdbId),
        isNull(diaryEntries.seasonNumber),
      ),
    )
    .get()

// Only adds what is missing: what the user wrote here wins over an export, and the same export can
// be imported again. The progress comes first, as a show that ends here has both.
export const importEntries = (
  userId: number,
  { progress, diary, watchlist }: ImportInput,
): ImportResult =>
  db.transaction(() => {
    const result: ImportResult = { progress: 0, diary: 0, watchlist: 0, kept: 0 }
    const count = (list: keyof ImportResult, added: number) => result[added ? list : 'kept']++

    for (const { abandoned, ...show } of progress) {
      const isKnown = isWatchedWhole(userId, 'tv', show.tmdbId)
      const added = isKnown
        ? 0
        : db
            .insert(showProgress)
            .values({ userId, ...show, abandonedAt: abandoned ? show.updatedAt : null })
            .onConflictDoNothing()
            .run().changes
      count('progress', added)
    }

    for (const entry of diary) {
      const { changes } = db
        .insert(diaryEntries)
        .values({ userId, ...entry })
        .onConflictDoNothing()
        .run()
      if (changes && entry.seasonNumber === null) removeFromWatchlist(userId, entry)
      count('diary', changes)
    }

    for (const entry of watchlist) {
      const added = isWatchedWhole(userId, entry.mediaType, entry.tmdbId)
        ? 0
        : db
            .insert(watchlistEntries)
            .values({ userId, ...entry })
            .onConflictDoNothing()
            .run().changes
      count('watchlist', added)
    }
    return result
  })
