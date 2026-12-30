import mongoose from 'mongoose'
import IDiaryEntry from '@shared-types/DiaryEntry'

const { Schema } = mongoose
const DiaryEntrySchema = new Schema<IDiaryEntry>({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  mediaType: { type: String, enum: ['movie', 'tv'], required: true },
  tmdbId: { type: Number, required: true },
  seasonNumber: { type: Number, min: 0, default: null },
  title: { type: String, required: true },
  posterPath: { type: String, default: null },
  firstWatchedAt: { type: Date, required: true },
  lastWatchedAt: { type: Date, required: true },
  rating: { type: Number, min: 1, max: 10, default: null },
  comment: { type: String, default: null },
})

DiaryEntrySchema.index({ user: 1, mediaType: 1, tmdbId: 1, seasonNumber: 1 }, { unique: true })

const DiaryEntryModel = mongoose.model<IDiaryEntry>('DiaryEntry', DiaryEntrySchema)

export default DiaryEntryModel
