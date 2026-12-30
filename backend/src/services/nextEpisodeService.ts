import { ShowProgress } from '@services/progressService'
import { getDetails, getSeasonDetails } from '@services/tmdbService'
import type { NextEpisode, ProgressEntry } from '@shared/types/progress.d.ts'
import type { TmdbTvShow } from '@shared/types/tmdb.d.ts'

export const withNextEpisode = async (progress: ShowProgress): Promise<ProgressEntry> => {
  const { tmdbId, title, posterPath, seasonNumber, episodeNumber } = progress
  const entry = { tmdbId, title, posterPath, seasonNumber, episodeNumber }
  // Nothing to look for on TMDB while nobody watches it
  if (progress.abandonedAt) return { ...entry, backdropPath: null, status: 'abandoned', next: null }
  try {
    const show = (await getDetails({ type: 'tv', id: tmdbId })) as TmdbTvShow
    const next = await findNextEpisode(show, progress)
    return {
      ...entry,
      posterPath: show.poster_path,
      backdropPath: show.backdrop_path,
      status: getStatus(next),
      next,
    }
  } catch {
    // Already logged by the TMDB service. One missing show must not hide the others.
    return { ...entry, backdropPath: null, status: 'unknown', next: null }
  }
}

// The numbers come from the season itself, as some shows do not start again from 1
async function findNextEpisode(
  show: TmdbTvShow,
  { seasonNumber, episodeNumber }: ShowProgress,
): Promise<NextEpisode | null> {
  const seasons = (show.seasons ?? [])
    .filter((season) => season.season_number >= seasonNumber && season.episode_count > 0)
    .filter((season) => season.season_number > seasonNumber || episodeNumber !== null)
    .sort((a, b) => a.season_number - b.season_number)

  for (const season of seasons) {
    const { episodes = [] } = await getSeasonDetails(show.id, season.season_number)
    const isCurrent = season.season_number === seasonNumber
    const episode = episodes.find(
      ({ episode_number: number }) => !isCurrent || number > (episodeNumber ?? 0),
    )
    if (episode) {
      return {
        seasonNumber: season.season_number,
        episodeNumber: episode.episode_number,
        name: episode.name,
        airDate: episode.air_date || null,
      }
    }
  }
  return null
}

function getStatus(next: NextEpisode | null): ProgressEntry['status'] {
  if (!next) return 'finished'
  const today = new Date().toISOString().slice(0, 10)
  return next.airDate && next.airDate <= today ? 'available' : 'waiting'
}
