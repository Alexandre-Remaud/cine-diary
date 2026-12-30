import type { DiaryTarget } from '@shared/types/diary.d.ts'
import type { TmdbMedia, TmdbMovie } from '@shared/types/tmdb.d.ts'

export const isMovie = (media: TmdbMedia): media is TmdbMovie => 'title' in media

export const getTitle = (media: TmdbMedia): string =>
  (isMovie(media) ? media.title : media.name) || '—'

export const getYear = (media: TmdbMedia): string =>
  (isMovie(media) ? media.release_date : media.first_air_date)?.split('-')[0] || '—'

// TMDB gives 0 to a title nobody has rated, such as one not out yet
export const getVote = (media: TmdbMedia): string | null =>
  media.vote_average ? media.vote_average.toFixed(1).replace('.', ',') : null

export const getRoute = (media: TmdbMedia) => ({
  name: 'MediaDetail',
  params: { id: media.id, type: isMovie(media) ? 'movie' : 'tv' },
})

// The page of a saved title, opened on its season if the entry is about one
export const getEntryRoute = (
  { mediaType, tmdbId }: Pick<DiaryTarget, 'mediaType' | 'tmdbId'>,
  season?: number | null,
) => ({
  name: 'MediaDetail',
  params: { type: mediaType, id: tmdbId },
  ...(season != null && { query: { saison: season } }),
})

export const getMediaKey = (media: TmdbMedia): string =>
  `${isMovie(media) ? 'movie' : 'tv'}-${media.id}`

// Out later, or announced without a date: nobody has rated it yet
export const isUpcoming = (media: TmdbMedia, today: string): boolean => {
  const date = isMovie(media) ? media.release_date : media.first_air_date
  return date ? date > today : !media.vote_count
}

export const getSeasonLabel = (seasonNumber: number): string =>
  seasonNumber === 0 ? 'Épisodes spéciaux' : `Saison ${seasonNumber}`

export const getEntryKind = ({
  mediaType,
  seasonNumber,
}: Pick<DiaryTarget, 'mediaType' | 'seasonNumber'>): string => {
  if (mediaType === 'movie') return 'Film'
  return seasonNumber === null ? 'Série' : getSeasonLabel(seasonNumber)
}

export const imageUrl = (
  path: string,
  size: 'w92' | 'w154' | 'w185' | 'w300' | 'w342' | 'w500' | 'w1280',
): string => `https://image.tmdb.org/t/p/${size}${path}`
