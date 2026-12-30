<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { storeToRefs } from 'pinia'
import BaseButton from '@/components/BaseButton.vue'
import MediaCard from '@/components/MediaCard.vue'
import { useGenreStore, type GenreSort } from '@/stores/genreStore'
import { GENRES } from '@/utils/genres'
import { getMediaKey } from '@/utils/media'

const SORTS: { value: GenreSort; label: string; query?: string }[] = [
  { value: 'popular', label: 'Populaires' },
  { value: 'top', label: 'Les mieux notés', query: 'notes' },
]

const props = defineProps<{
  type: 'movie' | 'tv'
  // Loads what the page shows when no genre is chosen
  loadRails: () => void
}>()

const route = useRoute()
const genreStore = useGenreStore()
const { results, page, loading, error, hasMore } = storeToRefs(genreStore)

// The URL holds the choice, so that it survives a reload and the back button
const genre = computed(() => GENRES[props.type].find(({ id }) => String(id) === route.query.genre))
const sort = computed(() => SORTS.find(({ query }) => query === route.query.tri) ?? SORTS[0]!)

watch(
  [genre, sort],
  () => {
    if (!genre.value) return props.loadRails()
    genreStore.open({ type: props.type, genre: genre.value.id, sort: sort.value.value })
  },
  { immediate: true },
)

// On a phone the genres scroll sideways: the chosen one may be out of sight
const chips = ref<HTMLElement | null>(null)
onMounted(() => {
  const current = chips.value?.querySelector<HTMLElement>('[aria-current]')
  if (current) chips.value!.scrollLeft = current.offsetLeft - chips.value!.clientWidth / 3
})

const chipClass = (selected: boolean) => [
  'inline-flex min-h-11 shrink-0 items-center rounded-full px-5 font-semibold whitespace-nowrap transition-colors',
  selected ? 'bg-ink text-ground' : 'bg-raised hover:bg-line',
]
</script>

<template>
  <nav aria-label="Genres" class="mt-6">
    <ul ref="chips" class="gutter relative flex gap-2 overflow-x-auto py-1 md:flex-wrap">
      <li class="flex">
        <RouterLink
          :to="{ query: {} }"
          :class="chipClass(!genre)"
          :aria-current="genre ? undefined : 'true'"
        >
          À la une
        </RouterLink>
      </li>
      <li v-for="{ id, name } in GENRES[type]" :key="id" class="flex">
        <RouterLink
          :to="{ query: { genre: id, ...(sort.query && { tri: sort.query }) } }"
          :class="chipClass(genre?.id === id)"
          :aria-current="genre?.id === id ? 'true' : undefined"
        >
          {{ name }}
        </RouterLink>
      </li>
    </ul>
  </nav>

  <slot v-if="!genre" />
  <section v-else class="gutter flex flex-1 flex-col py-8" :aria-label="genre.name">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <h2 class="title text-4xl md:text-6xl">{{ genre.name }}</h2>
      <ul class="flex flex-wrap gap-2" aria-label="Tri">
        <li v-for="{ value, label, query } in SORTS" :key="value">
          <RouterLink
            :to="{ query: { genre: genre.id, ...(query && { tri: query }) } }"
            replace
            :class="chipClass(sort.value === value)"
            :aria-current="sort.value === value ? 'true' : undefined"
          >
            {{ label }}
          </RouterLink>
        </li>
      </ul>
    </div>

    <p class="sr-only" role="status">{{ loading ? 'Chargement en cours' : '' }}</p>

    <ul
      v-if="results.length || loading"
      class="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 lg:gap-x-5 xl:grid-cols-6"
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
      Aucun titre dans ce genre.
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
