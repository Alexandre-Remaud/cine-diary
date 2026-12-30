<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { storeToRefs } from 'pinia'
import BaseButton from '@/components/BaseButton.vue'
import GenrePicker from '@/components/GenrePicker.vue'
import MediaCard from '@/components/MediaCard.vue'
import OriginPicker from '@/components/OriginPicker.vue'
import { useGenreStore, type GenreSort } from '@/stores/genreStore'
import { useOriginStore } from '@/stores/originStore'
import { useTmdbStore } from '@/stores/tmdbStore'
import { GENRES } from '@/utils/genres'
import { getMediaKey } from '@/utils/media'

const SORTS: { value: GenreSort; label: string; query?: string }[] = [
  { value: 'popular', label: 'Populaires' },
  { value: 'top', label: 'Les mieux notés', query: 'notes' },
]

const ORIGIN_PAUSE_MS = 600

const props = defineProps<{
  title: string
  type: 'movie' | 'tv'
  // Loads what the page shows when no genre is chosen
  loadRails: () => void
}>()

const route = useRoute()
const genreStore = useGenreStore()
const originStore = useOriginStore()
const tmdbStore = useTmdbStore()
const { results, page, loading, error, hasMore } = storeToRefs(genreStore)

// The URL holds the choice, so that it survives a reload and the back button
const genre = computed(() => GENRES[props.type].find(({ id }) => String(id) === route.query.genre))
const sort = computed(() => SORTS.find(({ query }) => query === route.query.tri) ?? SORTS[0]!)

let originTimer: ReturnType<typeof setTimeout> | undefined
// From the choice of an origin to the load that follows the pause
const waiting = ref(false)
const updating = computed(() => waiting.value || (genre.value ? loading.value : tmdbStore.loading))

const load = () => {
  clearTimeout(originTimer)
  waiting.value = false
  if (!genre.value) return props.loadRails()
  genreStore.open({
    type: props.type,
    genre: genre.value.id,
    sort: sort.value.value,
    origin: originStore.param,
  })
}

watch([genre, sort], load, { immediate: true })
// Several origins can be ticked in a row: a single load for all of them
watch(
  () => originStore.param,
  () => {
    clearTimeout(originTimer)
    waiting.value = true
    originTimer = setTimeout(load, ORIGIN_PAUSE_MS)
  },
)
onBeforeUnmount(() => clearTimeout(originTimer))
</script>

<template>
  <header
    class="gutter relative flex flex-wrap items-end gap-x-6 gap-y-5 pt-10 md:items-baseline md:gap-x-10 md:pt-14"
  >
    <h1 class="title text-7xl md:text-9xl">{{ title }}</h1>
    <div class="flex w-full flex-wrap items-baseline gap-3 md:ml-auto md:w-auto md:justify-end">
      <GenrePicker
        class="max-md:grow"
        :genres="GENRES[type]"
        :current="genre"
        :sort-query="sort.query ? { tri: sort.query } : {}"
      />
      <OriginPicker class="max-md:grow" :updating="updating" />
      <!-- Before the filters on a wide screen, so that these stay at the same place -->
      <ul
        v-if="genre"
        class="flex gap-6 font-medium max-md:w-full md:order-first md:mr-5"
        aria-label="Tri"
      >
        <li v-for="{ value, label, query } in SORTS" :key="value">
          <RouterLink
            :to="{ query: { genre: genre.id, ...(query && { tri: query }) } }"
            replace
            class="text-muted hover:text-ink aria-[current=true]:border-accent aria-[current=true]:text-ink flex min-h-11 items-center border-b-2 border-transparent transition-colors"
            :aria-current="sort.value === value ? 'true' : undefined"
          >
            {{ label }}
          </RouterLink>
        </li>
      </ul>
    </div>
  </header>

  <div v-if="!genre" class="transition-opacity" :class="{ 'opacity-40': waiting }"><slot /></div>
  <section
    v-else
    class="gutter flex flex-1 flex-col pt-6 pb-8 transition-opacity md:pt-8"
    :class="{ 'opacity-40': waiting }"
    :aria-label="genre.name"
  >
    <h2 class="sr-only">{{ genre.name }}</h2>
    <p class="sr-only" role="status">{{ loading ? 'Chargement en cours' : '' }}</p>

    <ul
      v-if="results.length || loading"
      class="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 lg:gap-x-5 xl:grid-cols-6"
      :aria-busy="loading"
    >
      <li v-for="media in results" :key="getMediaKey(media)" class="min-w-0">
        <MediaCard :media="media" />
      </li>
      <template v-if="loading && !page">
        <li v-for="n in 12" :key="n" aria-hidden="true">
          <div class="bg-surface aspect-2/3 animate-pulse rounded-md"></div>
        </li>
      </template>
    </ul>

    <p v-if="error" role="alert" class="text-danger mt-8">{{ error }}</p>
    <p v-else-if="!loading && !results.length" role="status" class="text-muted mt-8 text-lg">
      Aucun titre pour ce choix.
    </p>

    <BaseButton
      v-if="hasMore || error"
      variant="secondary"
      class="mt-10 self-center"
      :loading="loading"
      @click="genreStore.loadNextPage()"
    >
      {{ error ? 'Réessayer' : 'Voir plus' }}
    </BaseButton>
  </section>
</template>
