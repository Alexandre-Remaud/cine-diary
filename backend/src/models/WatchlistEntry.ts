import mongoose from 'mongoose'
import IWatchlistEntry from '@shared-types/WatchlistEntry'

const { Schema } = mongoose
const WatchlistEntrySchema = new Schema<IWatchlistEntry>({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  mediaType: { type: String, enum: ['movie', 'tv'], required: true },
  tmdbId: { type: Number, required: true },
  title: { type: String, required: true },
  posterPath: { type: String, default: null },
  addedAt: { type: Date, required: true },
})

WatchlistEntrySchema.index({ user: 1, mediaType: 1, tmdbId: 1 }, { unique: true })

const WatchlistEntryModel = mongoose.model<IWatchlistEntry>('WatchlistEntry', WatchlistEntrySchema)

export default WatchlistEntryModel
