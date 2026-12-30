import type { ProgressEntry } from '@shared/types/progress.d.ts'
import { useSaving } from '@/composables/useSaving'
import { useConfirmStore } from '@/stores/confirmStore'
import { useProgressStore } from '@/stores/progressStore'

type Show = Pick<ProgressEntry, 'tmdbId' | 'title'>

// Stopping a show keeps its episode, so nothing is lost and no question is needed
export function useAbandon() {
  const confirmStore = useConfirmStore()
  const progressStore = useProgressStore()
  const { saving, run } = useSaving()

  const abandon = ({ tmdbId, title }: Show) =>
    run(
      () => progressStore.abandon(tmdbId),
      `«\u00a0${title}\u00a0» abandonnée, à retrouver dans le journal`,
      () => progressStore.resume(tmdbId),
    )

  const resume = ({ tmdbId, title }: Show) =>
    run(
      () => progressStore.resume(tmdbId),
      `«\u00a0${title}\u00a0» de retour dans les séries en cours`,
    )

  const erase = async ({ tmdbId, title }: Show) => {
    const confirmed = await confirmStore.ask({
      title: 'Effacer la progression\u00a0?',
      message: `Votre avancée dans «\u00a0${title}\u00a0» sera effacée, comme si vous ne l’aviez jamais commencée. Votre journal ne change pas.`,
      confirmLabel: 'Effacer',
      danger: true,
    })
    if (!confirmed) return
    return run(() => progressStore.remove(tmdbId), 'Progression effacée')
  }

  return { saving, abandon, resume, erase }
}
