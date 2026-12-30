<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import type { WatchlistPick } from '@shared/types/watchlist.d.ts'
import BaseButton from '@/components/BaseButton.vue'
import MediaPoster from '@/components/MediaPoster.vue'
import RetryError from '@/components/RetryError.vue'
import api from '@/plugins/axios'
import { useWatchlistStore } from '@/stores/watchlistStore'
import { formatDuration } from '@/utils/date'
import { DURATIONS, getCandidates, type DrawFilters } from '@/utils/draw'
import { getEntryRoute } from '@/utils/media'
import { Dices } from '@lucide/vue'

const watchlistStore = useWatchlistStore()

const open = ref(false)
const picks = ref<WatchlistPick[] | null>(null)
const loading = ref(false)
const failed = ref(false)
const filters = reactive<DrawFilters>({ type: 'all', duration: 0, genre: '' })
const drawn = ref<WatchlistPick | null>(null)

// Only when asked: the first time, the API reads on TMDB the titles it does not know yet
const load = async () => {
  loading.value = true
  failed.value = false
  try {
    picks.value = (await api.get<WatchlistPick[]>('/watchlist/picks')).data
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}

const toggle = () => {
  open.value = !open.value
  // Each time, as the list may have changed
  if (open.value && !loading.value) load()
}

// Without the titles taken out of the list since they were read
const listed = computed(() =>
  (picks.value ?? []).filter((pick) => watchlistStore.includes(pick.mediaType, pick.tmdbId)),
)
const genres = computed(() =>
  [...new Set(listed.value.flatMap((pick) => pick.genres))].sort((a, b) =>
    a.localeCompare(b, 'fr'),
  ),
)
const candidates = computed(() => getCandidates(listed.value, filters))
const result = computed(() =>
  drawn.value && candidates.value.includes(drawn.value) ? drawn.value : null,
)

watch(filters, () => (drawn.value = null))

// Never the same title twice in a row
const draw = () => {
  const others = candidates.value.filter((pick) => pick !== drawn.value)
  const choices = others.length ? others : candidates.value
  drawn.value = choices[Math.floor(Math.random() * choices.length)] ?? null
}

const selectClasses =
  'bg-raised hover:bg-line min-h-11 cursor-pointer rounded-full border-r-12 border-transparent pl-4 font-semibold transition-colors'
</script>

<template>
  <section class="mt-6">
    <BaseButton size="lg" :icon="Dices" :aria-expanded="open" @click="toggle">
      Ce soir, je regarde quoi&nbsp;?
    </BaseButton>

    <div v-if="open" class="bg-surface mt-4 max-w-2xl rounded-xl p-5 md:p-7">
      <p v-if="loading && !picks" class="text-muted animate-pulse">Lecture de votre liste...</p>
      <RetryError v-else-if="failed" message="La liste n’a pas pu être lue." @retry="load" />
      <template v-else>
        <div class="flex flex-wrap gap-2">
          <select v-model="filters.type" aria-label="Type" :class="selectClasses">
            <option value="all">Films et séries</option>
            <option value="movie">Films</option>
            <option value="tv">Séries</option>
          </select>
          <select v-model="filters.duration" aria-label="Durée" :class="selectClasses">
            <option v-for="{ value, label } in DURATIONS" :key="value" :value="value">
              {{ value ? label : 'Toutes les durées' }}
            </option>
          </select>
          <select v-model="filters.genre" aria-label="Genre" :class="selectClasses">
            <option value="">Tous les genres</option>
            <option v-for="genre in genres" :key="genre" :value="genre">{{ genre }}</option>
          </select>
        </div>
        <p v-if="filters.duration" class="text-muted mt-2 text-sm">
          Pour une série, c’est la durée d’un épisode.
        </p>

        <div v-if="result" class="mt-5 flex gap-5" role="status">
          <MediaPoster :path="result.posterPath" :title="result.title" class="w-28 shrink-0" />
          <div class="min-w-0">
            <p class="title text-4xl">{{ result.title }}</p>
            <p class="mt-2 font-semibold">
              {{ result.mediaType === 'movie' ? 'Film' : 'Série' }}
              <template v-if="result.runtime"> · {{ formatDuration(result.runtime) }}</template>
            </p>
            <p v-if="result.genres.length" class="text-muted">{{ result.genres.join(', ') }}</p>
            <BaseButton :to="getEntryRoute(result)" variant="ghost" class="mt-4">
              Voir la fiche
            </BaseButton>
          </div>
        </div>

        <p v-if="!candidates.length" class="text-muted mt-5" role="status">
          Aucun titre sorti de votre liste ne correspond.
        </p>
        <BaseButton
          v-else-if="!result || candidates.length > 1"
          variant="secondary"
          class="mt-5"
          @click="draw"
        >
          {{ result ? 'Un autre' : 'Tirer au sort' }}
        </BaseButton>
      </template>
    </div>
  </section>
</template>
