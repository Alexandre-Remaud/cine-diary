import type { ProgressEntry } from '@shared/types/progress.d.ts'
import { useSaving } from '@/composables/useSaving'
import { useSeasonEnd } from '@/composables/useSeasonEnd'
import { useProgressStore } from '@/stores/progressStore'
import { useUiStore } from '@/stores/uiStore'

export function useNextEpisode() {
  const progressStore = useProgressStore()
  const uiStore = useUiStore()
  const { saving, run } = useSaving()
  const { offerDiary } = useSeasonEnd()

  const watchNext = async (entry: ProgressEntry) => {
    const { tmdbId, title, posterPath, next } = entry
    if (!next) return
    const { seasonNumber, episodeNumber } = next
    let saved: ProgressEntry | undefined
    await run(
      async () => {
        const episode = { tmdbId, title, posterPath, seasonNumber, episodeNumber }
        saved = await progressStore.save(episode)
      },
      `«\u00a0${title}\u00a0»\u00a0: saison ${seasonNumber}, épisode ${episodeNumber} vu`,
      () => progressStore.restore(entry),
    )
    if (!saved || (await offerDiary(saved))) return
    if (saved.status === 'finished')
      uiStore.addToast('info', `«\u00a0${title}\u00a0»\u00a0: vous avez tout vu`)
  }

  return { saving, run, watchNext }
}
