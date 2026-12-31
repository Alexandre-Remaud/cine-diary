import { and, count, countDistinct, desc, eq, isNull } from 'drizzle-orm'
import { db } from '@db/client'
import { diaryEntries, showProgress, users, watchlistEntries } from '@db/schema'
import type { AccountActivity } from '@shared/types/admin.d.ts'

// The latest seen first. Each figure is counted apart: joining these tables together would
// multiply their rows.
export const getAccounts = (): AccountActivity[] => {
  const movies = db.$count(
    diaryEntries,
    and(eq(diaryEntries.userId, users.id), eq(diaryEntries.mediaType, 'movie')),
  )
  const toWatch = db.$count(watchlistEntries, eq(watchlistEntries.userId, users.id))
  const inProgress = db.$count(
    showProgress,
    and(eq(showProgress.userId, users.id), isNull(showProgress.abandonedAt)),
  )
  const shows = db
    .select({ userId: diaryEntries.userId, total: countDistinct(diaryEntries.tmdbId).as('shows') })
    .from(diaryEntries)
    .where(eq(diaryEntries.mediaType, 'tv'))
    .groupBy(diaryEntries.userId)
    .as('shows')
  const ratings = db
    .select({ userId: diaryEntries.userId, total: count(diaryEntries.rating).as('ratings') })
    .from(diaryEntries)
    .groupBy(diaryEntries.userId)
    .as('ratings')

  return db
    .select({
      id: users.id,
      email: users.email,
      nickname: users.nickname,
      createdAt: users.createdAt,
      lastSeenAt: users.lastSeenAt,
      movies,
      shows: shows.total,
      inProgress,
      toWatch,
      ratings: ratings.total,
    })
    .from(users)
    .leftJoin(shows, eq(shows.userId, users.id))
    .leftJoin(ratings, eq(ratings.userId, users.id))
    .orderBy(desc(users.lastSeenAt), desc(users.id))
    .all()
    .map((account) => ({
      ...account,
      createdAt: account.createdAt.toISOString(),
      lastSeenAt: account.lastSeenAt?.toISOString() ?? null,
      shows: account.shows ?? 0,
      ratings: account.ratings ?? 0,
    }))
}
