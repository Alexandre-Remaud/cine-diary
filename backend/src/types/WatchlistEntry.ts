import { Types } from 'mongoose'
import type { WatchlistEntry as PublicWatchlistEntry } from '@shared/types/watchlist.d.ts'

export interface WatchlistEntry extends Omit<PublicWatchlistEntry, 'addedAt'> {
  user: Types.ObjectId
  addedAt: Date
}

export default WatchlistEntry
