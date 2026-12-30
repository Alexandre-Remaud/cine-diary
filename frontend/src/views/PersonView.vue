<script lang="ts">
// The people already seen, so that the back button finds the page whole, at the same scroll
const seen = new Map<number, TmdbPerson>()
</script>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { AxiosError } from 'axios'
import type { TmdbMedia, TmdbPerson } from '@shared/types/tmdb.d.ts'
import MediaCard from '@/components/MediaCard.vue'
import MediaPoster from '@/components/MediaPoster.vue'
import RetryError from '@/components/RetryError.vue'
import api from '@/plugins/axios'
import { useAuthStore } from '@/stores/authStore'
import { useDiaryStore } from '@/stores/diaryStore'
import { useProgressStore } from '@/stores/progressStore'
import { formatAirDate, toDay } from '@/utils/date'
import { getMediaKey, isUpcoming } from '@/utils/media'
import { usePageTitle } from '@/composables/usePageTitle'

const props = defineProps<{
  id: number
}>()

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const diaryStore = useDiaryStore()
const progressStore = useProgressStore()

const person = ref<TmdbPerson | null>(seen.get(props.id) ?? null)
const error = ref<string | null>(null)
usePageTitle(() => person.value?.name)
const expanded = ref(false)

const tabs = computed(() => [
  { value: 'movie', label: 'Films', items: person.value?.movies ?? [] },
  { value: 'tv', label: 'Séries', items: person.value?.shows ?? [] },
])
// The URL holds the tab, so that it survives the back button
const tab = computed(() => {
  const [movies, shows] = tabs.value
  const asked = tabs.value.find(({ value }) => value === route.query.type)
  return asked ?? (!movies.items.length && shows.items.length ? shows : movies)
})

const selectTab = (type: string) => router.replace({ query: { ...route.query, type } })

// A title counts as seen with any of its seasons in the diary, or once started
const seenKeys = computed(
  () =>
    new Set([
      ...diaryStore.entries.map(({ mediaType, tmdbId }) => `${mediaType}-${tmdbId}`),
      ...progressStore.entries.map(({ tmdbId }) => `tv-${tmdbId}`),
    ]),
)
const isSeen = (media: TmdbMedia) => seenKeys.value.has(getMediaKey(media))

const today = toDay(new Date().toISOString())
const released = computed(() => tab.value.items.filter((media) => !isUpcoming(media, today)))
// The next one first, those without a date last
const upcoming = computed(() =>
  tab.value.items.filter((media) => isUpcoming(media, today)).reverse(),
)

const filters = computed(() => [
  { value: 'all', label: 'Tout', items: released.value },
  { value: 'seen', label: 'Vus', items: released.value.filter(isSeen) },
  { value: 'unseen', label: 'Pas vus', items: released.value.filter((media) => !isSeen(media)) },
])
const canFilter = computed(() => diaryStore.loaded && progressStore.loaded)
const filter = computed(() => {
  const asked = canFilter.value && filters.value.find(({ value }) => value === route.query.vu)
  return asked || filters.value[0]!
})
const selectFilter = (value: string) =>
  router.replace({ query: { ...route.query, vu: value === 'all' ? undefined : value } })

const gridClasses =
  'grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 lg:gap-x-5 xl:grid-cols-6'

const load = async () => {
  if (person.value) return
  error.value = null
  try {
    person.value = (await api.get<TmdbPerson>(`/tmdb/person/${props.id}`)).data
    seen.set(props.id, person.value)
  } catch (err) {
    const { response } = err as AxiosError<{ message?: string }>
    error.value = response?.data?.message || 'Erreur lors du chargement de la filmographie'
  }
}

onMounted(() => {
  load()
  if (!authStore.isAuthenticated) return
  diaryStore.load()
  progressStore.load()
})
</script>

<template>
  <RetryError
    v-if="error"
    :message="error"
    class="gutter m-auto justify-center py-32 text-center"
    @retry="load"
  />
  <p v-else-if="!person" class="text-muted m-auto animate-pulse py-32">Chargement...</p>
  <div v-else class="gutter pt-10 pb-8 md:pt-14">
    <header class="grid gap-x-12 gap-y-6 md:grid-cols-[14rem_minmax(0,1fr)]">
      <MediaPoster
        :path="person.profilePath"
        :title="person.name"
        :alt="`Photo de ${person.name}`"
        class="w-36 self-start md:w-full"
      />
      <div class="min-w-0">
        <h1 class="title text-6xl lg:text-8xl">{{ person.name }}</h1>
        <p v-if="person.birthday" class="mt-4 font-semibold">
          {{ formatAirDate(person.birthday) }}
          <template v-if="person.deathday"> – {{ formatAirDate(person.deathday) }}</template>
          <span v-if="person.placeOfBirth" class="text-muted"> · {{ person.placeOfBirth }}</span>
        </p>
        <template v-if="person.biography">
          <p
            class="mt-4 max-w-[65ch] text-lg whitespace-pre-line"
            :class="{ 'line-clamp-6': !expanded }"
          >
            {{ person.biography }}
          </p>
          <button
            v-if="person.biography.length > 400"
            type="button"
            class="text-accent mt-2 min-h-11 font-semibold hover:underline"
            :aria-expanded="expanded"
            @click="expanded = !expanded"
          >
            {{ expanded ? 'Réduire' : 'Lire la suite' }}
          </button>
        </template>
      </div>
    </header>

    <h2 class="title mt-12 text-4xl md:text-5xl">Filmographie</h2>
    <div class="mt-4 flex flex-wrap gap-2">
      <button
        v-for="{ value, label, items } in tabs"
        :key="value"
        type="button"
        class="min-h-11 rounded-full px-5 font-semibold transition-colors"
        :class="tab.value === value ? 'bg-ink text-ground' : 'bg-raised hover:bg-line'"
        :aria-pressed="tab.value === value"
        @click="selectTab(value)"
      >
        {{ label }} ({{ items.length }})
      </button>
    </div>
    <div v-if="canFilter && released.length" class="mt-3 flex flex-wrap gap-x-2 gap-y-1">
      <button
        v-for="{ value, label, items } in filters"
        :key="value"
        type="button"
        class="min-h-11 rounded-full px-4 transition-colors"
        :class="filter.value === value ? 'bg-raised font-semibold' : 'text-muted hover:text-ink'"
        :aria-pressed="filter.value === value"
        @click="selectFilter(value)"
      >
        {{ label }} ({{ items.length }})
      </button>
    </div>

    <section v-if="upcoming.length && filter.value === 'all'" class="mt-8">
      <h3 class="title text-3xl">À venir</h3>
      <ul class="mt-4" :class="gridClasses">
        <li v-for="media in upcoming" :key="getMediaKey(media)" class="min-w-0">
          <MediaCard :media="media" />
        </li>
      </ul>
    </section>

    <h3
      v-if="upcoming.length && filter.value === 'all' && released.length"
      class="title mt-10 text-3xl"
    >
      Déjà sortis
    </h3>
    <ul v-if="filter.items.length" class="mt-6" :class="gridClasses">
      <li v-for="media in filter.items" :key="getMediaKey(media)" class="min-w-0">
        <MediaCard :media="media" />
      </li>
    </ul>
    <p v-else-if="!tab.items.length || filter.value !== 'all'" class="text-muted mt-6">
      Aucun titre
    </p>
  </div>
</template>
