import { sql } from 'drizzle-orm'
import { check, index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core'

export const users = sqliteTable('users', {
  id: integer().primaryKey(),
  email: text().notNull().unique(),
  nickname: text(),
  passwordHash: text('password_hash').notNull(),
  // The first account. Only this one can invite people from the app and follow the accounts.
  isAdmin: integer('is_admin', { mode: 'boolean' }).notNull().default(false),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
  // Written once a day at most: each change of the database makes a new backup
  lastSeenAt: integer('last_seen_at', { mode: 'timestamp_ms' }),
})

const userId = () =>
  integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' })

export const sessions = sqliteTable(
  'sessions',
  {
    // The token itself is only in the cookie, so that a leaked database opens no session
    tokenHash: text('token_hash').primaryKey(),
    userId: userId(),
    expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
  },
  (table) => [index('sessions_user_id_idx').on(table.userId)],
)

// Each one lets a single account be created while registration is closed
export const invitations = sqliteTable('invitations', {
  // The token itself is only in the link
  tokenHash: text('token_hash').primaryKey(),
  expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
})

// Someone who asked for an account, which is only created once the link sent to this email is opened
export const signupRequests = sqliteTable('signup_requests', {
  email: text().primaryKey(),
  // The token itself is only in the link
  tokenHash: text('token_hash').notNull().unique(),
  expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
})

// At most one per user, who can choose a new password with it
export const passwordResets = sqliteTable('password_resets', {
  userId: integer('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  // The token itself is only in the link
  tokenHash: text('token_hash').notNull().unique(),
  expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
})

export const diaryEntries = sqliteTable(
  'diary_entries',
  {
    id: integer().primaryKey(),
    userId: userId(),
    mediaType: text('media_type', { enum: ['movie', 'tv'] }).notNull(),
    tmdbId: integer('tmdb_id').notNull(),
    seasonNumber: integer('season_number'),
    title: text().notNull(),
    posterPath: text('poster_path'),
    // null when the user no longer knows the date
    firstWatchedAt: integer('first_watched_at', { mode: 'timestamp_ms' }),
    lastWatchedAt: integer('last_watched_at', { mode: 'timestamp_ms' }),
    rating: integer(),
    comment: text(),
  },
  (table) => [
    // Two indexes, as SQLite sees every NULL as different: the first one alone would allow
    // several entries for the same movie
    uniqueIndex('diary_entries_season_idx').on(
      table.userId,
      table.mediaType,
      table.tmdbId,
      table.seasonNumber,
    ),
    uniqueIndex('diary_entries_title_idx')
      .on(table.userId, table.mediaType, table.tmdbId)
      .where(sql`${table.seasonNumber} is null`),
    check('diary_entries_media_type_check', sql`${table.mediaType} in ('movie', 'tv')`),
    check('diary_entries_rating_check', sql`${table.rating} between 1 and 10`),
  ],
)

export const watchlistEntries = sqliteTable(
  'watchlist_entries',
  {
    id: integer().primaryKey(),
    userId: userId(),
    mediaType: text('media_type', { enum: ['movie', 'tv'] }).notNull(),
    tmdbId: integer('tmdb_id').notNull(),
    title: text().notNull(),
    posterPath: text('poster_path'),
    addedAt: integer('added_at', { mode: 'timestamp_ms' }).notNull(),
    // Copied from TMDB to draw a title without asking it for each one, and refreshed with time
    runtime: integer(),
    genres: text({ mode: 'json' }).$type<string[]>(),
    releaseDate: text('release_date'),
    detailsAt: integer('details_at', { mode: 'timestamp_ms' }),
  },
  (table) => [
    uniqueIndex('watchlist_entries_target_idx').on(table.userId, table.mediaType, table.tmdbId),
    check('watchlist_entries_media_type_check', sql`${table.mediaType} in ('movie', 'tv')`),
  ],
)

export const showProgress = sqliteTable(
  'show_progress',
  {
    id: integer().primaryKey(),
    userId: userId(),
    tmdbId: integer('tmdb_id').notNull(),
    title: text().notNull(),
    posterPath: text('poster_path'),
    // The last episode watched
    seasonNumber: integer('season_number').notNull(),
    // null for the whole season
    episodeNumber: integer('episode_number'),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
    // null while the show is followed. The episode is kept, to go on from there one day.
    abandonedAt: integer('abandoned_at', { mode: 'timestamp_ms' }),
  },
  (table) => [uniqueIndex('show_progress_target_idx').on(table.userId, table.tmdbId)],
)
