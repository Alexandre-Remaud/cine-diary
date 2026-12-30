<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { TmdbMedia } from '@shared/types/tmdb.d.ts'
import TmdbRail from '@/components/TmdbRail.vue'
import api from '@/plugins/axios'
import { useDiaryStore } from '@/stores/diaryStore'
import { useProgressStore } from '@/stores/progressStore'
import { useWatchlistStore } from '@/stores/watchlistStore'
import { LIKED_RATING, mergeSuggestions, pickSeeds } from '@/utils/suggestions'
import { Sparkles } from '@lucide/vue'

const diaryStore = useDiaryStore()
const progressStore = useProgressStore()
const watchlistStore = useWatchlistStore()

const lists = ref<TmdbMedia[][]>([])
const loading = ref(false)
const error = ref<string | null>(null)

// Known together, so that the suggestions are only asked once
const isReady = computed(() => diaryStore.loaded && (progressStore.loaded || !!progressStore.error))
const seeds = computed(() =>
  isReady.value
    ? pickSeeds(
        diaryStore.entries,
        progressStore.abandoned.map(({ tmdbId }) => tmdbId),
      )
    : [],
)
const seedKeys = computed(() =>
  seeds.value.map(({ mediaType, tmdbId }) => `${mediaType}/${tmdbId}`).join(),
)

let latestRequest = 0

// The API keeps these answers for an hour: at most three calls to TMDB in that time
const load = async () => {
  const request = ++latestRequest
  if (!seedKeys.value) return
  loading.value = true
  error.value = null
  try {
    const answers = await Promise.all(
      seedKeys.value.split(',').map((key) => api.get<TmdbMedia[]>(`/tmdb/${key}/recommendations`)),
    )
    if (request === latestRequest) lists.value = answers.map(({ data }) => data)
  } catch {
    if (request === latestRequest) error.value = 'Les suggestions n’ont pas pu être chargées.'
  } finally {
    if (request === latestRequest) loading.value = false
  }
}
watch(seedKeys, load, { immediate: true })

const suggestions = computed(() =>
  mergeSuggestions(
    lists.value,
    new Set(
      [...diaryStore.entries, ...watchlistStore.entries]
        .map(({ mediaType, tmdbId }) => `${mediaType}-${tmdbId}`)
        .concat(progressStore.entries.map(({ tmdbId }) => `tv-${tmdbId}`)),
    ),
  ),
)
</script>

<template>
  <TmdbRail
    v-if="seeds.length && (loading || error || suggestions.length)"
    title="Pour vous"
    :items="suggestions"
    :loading="loading"
    :error="error"
    :retry="load"
    :icon="Sparkles"
  />
  <section v-else-if="isReady && !seeds.length" class="gutter">
    <h2 class="title flex items-center gap-2.5 text-3xl md:text-4xl">
      <Sparkles class="text-accent size-6 shrink-0" />Pour vous
    </h2>
    <p class="text-muted mt-3 max-w-prose">
      Notez {{ LIKED_RATING }} ou plus un titre que vous avez aimé, et des suggestions apparaîtront
      ici.
    </p>
  </section>
</template>
