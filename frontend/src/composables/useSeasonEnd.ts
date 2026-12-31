import { useRouter } from 'vue-router'
import type { ProgressEntry } from '@shared/types/progress.d.ts'
import { useSaving } from '@/composables/useSaving'
import { useConfirmStore } from '@/stores/confirmStore'
import { useDiaryStore } from '@/stores/diaryStore'
import { useProgressStore } from '@/stores/progressStore'
import { getDiaryPanelId, getEntryRoute, getSeasonLabel } from '@/utils/media'

// Ticking the last episode of a season only moves the progress: the diary would never know about it
export function useSeasonEnd() {
  const confirmStore = useConfirmStore()
  const diaryStore = useDiaryStore()
  const progressStore = useProgressStore()
  const router = useRouter()
  const { run } = useSaving()

  // Given the progress just saved. Resolves to false when there was nothing to offer.
  const offerDiary = async (
    progress: ProgressEntry,
    seasonPoster?: string | null,
  ): Promise<boolean> => {
    const { tmdbId, title, posterPath, seasonNumber, episodeNumber, status, next } = progress
    const isSeasonOver = status !== 'unknown' && next?.seasonNumber !== seasonNumber
    if (!isSeasonOver || !diaryStore.loaded) return false

    const entries = diaryStore.entries.filter(
      (entry) => entry.mediaType === 'tv' && entry.tmdbId === tmdbId,
    )
    const known = entries.map((entry) => entry.seasonNumber)
    if (known.includes(null) || known.includes(seasonNumber)) return false

    // The whole show at its very end, unless the user keeps its seasons one by one
    const isShow = status === 'finished' && !entries.length
    const name = `«\u00a0${title}\u00a0»${isShow ? '' : ` (${getSeasonLabel(seasonNumber)})`}`
    const confirmed = await confirmStore.ask({
      title: isShow ? 'Série terminée\u00a0!' : `${getSeasonLabel(seasonNumber)} terminée\u00a0!`,
      message: `Ajouter ${name} à votre journal\u00a0? Vous pourrez ensuite lui donner une note.`,
      confirmLabel: 'Ajouter et noter',
      cancelLabel: 'Pas maintenant',
    })
    if (!confirmed) return true

    const season = isShow ? null : seasonNumber
    const target = { mediaType: 'tv' as const, tmdbId, seasonNumber: season }
    const saved = await run(async () => {
      await diaryStore.save({
        ...target,
        title,
        posterPath: (!isShow && seasonPoster) || posterPath,
      })
      // The API forgets the progress of a show marked as watched. Kept here, at its end, so that
      // the show comes back on the home page with its next season.
      if (isShow)
        await progressStore.save({ tmdbId, title, posterPath, seasonNumber, episodeNumber })
    }, 'Ajouté au journal')
    if (!saved) return true
    diaryStore.toRate = target
    const route = router.resolve(getEntryRoute(target, season))
    if (route.path !== router.currentRoute.value.path) await router.push(route)
    // Already in the page, at the end of a long list of episodes
    else document.getElementById(getDiaryPanelId(season))?.scrollIntoView?.()
    return true
  }

  return { offerDiary }
}
