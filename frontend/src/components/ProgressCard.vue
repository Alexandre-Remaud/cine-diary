<script setup lang="ts">
import { computed } from 'vue'
import type { ProgressEntry } from '@shared/types/progress.d.ts'
import EntryCard from '@/components/EntryCard.vue'
import { useNextEpisode } from '@/composables/useNextEpisode'
import { useConfirmStore } from '@/stores/confirmStore'
import { useProgressStore } from '@/stores/progressStore'
import { formatAirDate } from '@/utils/date'
import { Check, X } from '@lucide/vue'

const props = defineProps<{
  entry: ProgressEntry
}>()

const confirmStore = useConfirmStore()
const progressStore = useProgressStore()
const { saving, run, watchNext } = useNextEpisode()

const card = computed(() => ({ ...props.entry, mediaType: 'tv' as const }))
const subtitle = computed(() => {
  const { status, next, seasonNumber, episodeNumber } = props.entry
  if (!next) {
    if (episodeNumber === null) return `Saison ${seasonNumber} vue`
    return episodeNumber === 0
      ? `Saison ${seasonNumber}`
      : `Vu\u00a0: S${seasonNumber} É${episodeNumber}`
  }
  const code = `S${next.seasonNumber} É${next.episodeNumber}`
  if (status === 'available') return `${code} · ${next.name}`
  return next.airDate ? `${code} le ${formatAirDate(next.airDate)}` : `${code} à venir`
})

const remove = async () => {
  const { title, tmdbId } = props.entry
  const confirmed = await confirmStore.ask({
    title: 'Retirer des séries en cours\u00a0?',
    message: `«\u00a0${title}\u00a0» ne sera plus suivie et votre avancée dans la série sera effacée.`,
    confirmLabel: 'Retirer la série',
    danger: true,
  })
  if (!confirmed) return
  return run(
    () => progressStore.remove(tmdbId),
    `«\u00a0${title}\u00a0» retiré des séries en cours`,
  )
}

const buttonClasses =
  'bg-ground/85 hover:bg-ground pointer-events-auto absolute flex size-11 items-center justify-center rounded-full transition-colors'
</script>

<template>
  <EntryCard :entry="card" :subtitle="subtitle">
    <div class="pointer-events-none absolute inset-x-0 top-0 aspect-2/3">
      <button
        type="button"
        class="top-2 right-2"
        :class="buttonClasses"
        :disabled="saving"
        :aria-label="`Retirer «&nbsp;${entry.title}&nbsp;» des séries en cours`"
        title="Retirer des séries en cours"
        @click="remove"
      >
        <X class="size-5" />
      </button>
      <button
        v-if="entry.status === 'available'"
        type="button"
        class="right-2 bottom-2"
        :class="buttonClasses"
        :disabled="saving"
        :aria-label="`Marquer l’épisode suivant de «&nbsp;${entry.title}&nbsp;» comme vu`"
        title="Épisode vu"
        @click="watchNext(entry)"
      >
        <Check class="size-5" />
      </button>
    </div>
  </EntryCard>
</template>
