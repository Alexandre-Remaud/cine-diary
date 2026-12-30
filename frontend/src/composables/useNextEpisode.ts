import type { ProgressEntry } from '@shared/types/progress.d.ts'
import { useSaving } from '@/composables/useSaving'
import { useProgressStore } from '@/stores/progressStore'
import { useUiStore } from '@/stores/uiStore'

export function useNextEpisode() {
  const progressStore = useProgressStore()
  const uiStore = useUiStore()
  const { saving, run } = useSaving()

  const watchNext = async ({ tmdbId, title, posterPath, next }: ProgressEntry) => {
    if (!next) return
    const { seasonNumber, episodeNumber } = next
    let status: ProgressEntry['status'] | undefined
    await run(async () => {
      const episode = { tmdbId, title, posterPath, seasonNumber, episodeNumber }
      status = (await progressStore.save(episode)).status
    }, `«\u00a0${title}\u00a0»\u00a0: saison ${seasonNumber}, épisode ${episodeNumber} vu`)
    if (status === 'finished')
      uiStore.addToast('info', `«\u00a0${title}\u00a0»\u00a0: vous avez tout vu`)
  }

  return { saving, run, watchNext }
}
