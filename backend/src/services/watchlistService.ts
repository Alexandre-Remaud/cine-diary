import WatchlistEntryModel from '@models/WatchlistEntry'
import IWatchlistEntry from '@shared-types/WatchlistEntry'
import { WatchlistEntryInput, WatchlistParams } from '@shared-types/WatchlistSchemas'
import type { WatchlistEntry } from '@shared/types/watchlist.d.ts'

export const getWatchlist = async (userId: string): Promise<WatchlistEntry[]> => {
  const entries = await WatchlistEntryModel.find({ user: userId }).sort({ addedAt: -1 })
  return entries.map(toPublicEntry)
}

export const addToWatchlist = async (
  userId: string,
  media: WatchlistParams,
  input: WatchlistEntryInput,
): Promise<WatchlistEntry> => {
  const entry = await WatchlistEntryModel.findOneAndUpdate(
    { user: userId, ...media },
    { $set: input, $setOnInsert: { addedAt: new Date() } },
    { upsert: true, new: true, runValidators: true },
  )
  return toPublicEntry(entry)
}

// Does nothing when the title is not in the list: most watched titles never were
export const removeFromWatchlist = async (
  userId: string,
  media: WatchlistParams,
): Promise<void> => {
  await WatchlistEntryModel.deleteOne({ user: userId, ...media })
}

function toPublicEntry(entry: IWatchlistEntry): WatchlistEntry {
  return {
    mediaType: entry.mediaType,
    tmdbId: entry.tmdbId,
    title: entry.title,
    posterPath: entry.posterPath,
    addedAt: entry.addedAt.toISOString(),
  }
}
