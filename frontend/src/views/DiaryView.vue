<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import type { DiaryEntry } from '@shared/types/diary.d.ts'
import BaseButton from '@/components/BaseButton.vue'
import DiaryRow from '@/components/DiaryRow.vue'
import EntryCard from '@/components/EntryCard.vue'
import LoadState from '@/components/LoadState.vue'
import { useDiaryStore } from '@/stores/diaryStore'
import { filterEntries, groupEntries, RATINGS, SORTS, TYPES } from '@/utils/diaryFilters'
import { getEntryKind } from '@/utils/media'
import { ChartColumn, LayoutGrid, List, Search, Star } from '@lucide/vue'

const VIEW_KEY = 'diary-view'
const TYPING_PAUSE_MS = 300

const route = useRoute()
const router = useRouter()
const diaryStore = useDiaryStore()
const { entries } = storeToRefs(diaryStore)

// The URL holds the filters, so that they survive a reload and the back button
const setQuery = (name: string, value: string, defaultValue: string) =>
  router.replace({
    query: { ...route.query, [name]: value === defaultValue ? undefined : value },
  })
const useFilter = <T extends string>(name: string, options: readonly { value: T }[]) => {
  const defaultValue = options[0]!.value
  return computed<T>({
    get: () => options.find(({ value }) => value === route.query[name])?.value ?? defaultValue,
    set: (value) => setQuery(name, value, defaultValue),
  })
}
const type = useFilter('type', TYPES)
const rating = useFilter('note', RATINGS)
const sort = useFilter('tri', SORTS)

const query = computed(() => String(route.query.q ?? ''))
const text = ref(query.value)
let sentText = text.value
let typingTimer: ReturnType<typeof setTimeout> | undefined
watch(text, (value) => {
  clearTimeout(typingTimer)
  if (value === sentText) return
  typingTimer = setTimeout(() => {
    sentText = value
    setQuery('q', value, '')
  }, TYPING_PAUSE_MS)
})
watch(query, (value) => {
  // Changed by a link and not by the field, whose text may already be ahead of the URL
  if (value !== sentText) text.value = sentText = value
})
onBeforeUnmount(() => clearTimeout(typingTimer))

const isCompact = ref(window.localStorage?.getItem(VIEW_KEY) === 'compact')
watch(isCompact, (value) => window.localStorage?.setItem(VIEW_KEY, value ? 'compact' : 'list'))

const filtered = computed(() =>
  filterEntries(entries.value, { type: type.value, rating: rating.value, text: text.value }),
)
const groups = computed(() => groupEntries(filtered.value, sort.value))
const isFiltered = computed(
  () => type.value !== 'all' || rating.value !== 'all' || !!text.value.trim(),
)

const resetFilters = () => {
  clearTimeout(typingTimer)
  text.value = sentText = ''
  router.replace({ query: { tri: route.query.tri } })
}

const getKey = ({ mediaType, tmdbId, seasonNumber }: DiaryEntry) =>
  `${mediaType}-${tmdbId}-${seasonNumber}`

const selectClasses =
  'bg-raised hover:bg-line min-h-11 cursor-pointer rounded-full border-r-12 border-transparent pl-4 font-semibold transition-colors'

onMounted(() => diaryStore.load())
</script>

<template>
  <div class="gutter flex flex-1 flex-col pt-10 pb-8 md:pt-14">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <h1 class="title text-7xl md:text-9xl">Mon journal</h1>
      <BaseButton
        v-if="entries.length"
        to="/journal/bilan"
        variant="secondary"
        :icon="ChartColumn"
        class="md:mb-3"
      >
        Bilan
      </BaseButton>
    </div>

    <LoadState :store="diaryStore">
      <template #empty>
        <p class="text-muted mt-8 max-w-prose text-lg">
          Rien pour l’instant. Ouvrez la fiche d’un film ou d’une série et marquez-le comme vu.
        </p>
        <BaseButton to="/recherche" :icon="Search" class="mt-6 self-start">
          Chercher un titre
        </BaseButton>
      </template>

      <form role="search" class="mt-8 flex flex-wrap gap-2" @submit.prevent>
        <div class="relative w-full sm:w-64">
          <Search
            class="text-muted pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2"
          />
          <input
            v-model="text"
            type="search"
            autocomplete="off"
            maxlength="200"
            placeholder="Chercher un titre"
            aria-label="Chercher un titre dans le journal"
            class="field bg-surface placeholder:text-muted/70 min-h-11 w-full rounded-full pr-4 pl-11"
          />
        </div>
        <select v-model="type" aria-label="Type" :class="selectClasses">
          <option v-for="{ value, label } in TYPES" :key="value" :value="value">{{ label }}</option>
        </select>
        <select v-model="rating" aria-label="Note" :class="selectClasses">
          <option v-for="{ value, label } in RATINGS" :key="value" :value="value">
            {{ label }}
          </option>
        </select>
        <select v-model="sort" aria-label="Tri" :class="selectClasses">
          <option v-for="{ value, label } in SORTS" :key="value" :value="value">{{ label }}</option>
        </select>
        <button
          type="button"
          class="bg-raised hover:bg-line flex size-11 items-center justify-center rounded-full transition-colors sm:ml-auto"
          :aria-pressed="isCompact"
          aria-label="Vue compacte"
          :title="isCompact ? 'Vue détaillée' : 'Vue compacte'"
          @click="isCompact = !isCompact"
        >
          <component :is="isCompact ? List : LayoutGrid" class="size-5" />
        </button>
      </form>

      <div v-if="isFiltered" class="mt-4 flex flex-wrap items-center gap-x-4" role="status">
        <p class="text-muted">
          {{ filtered.length }} {{ filtered.length > 1 ? 'titres' : 'titre' }} sur
          {{ entries.length }}
        </p>
        <BaseButton variant="text" size="sm" @click="resetFilters">Effacer les filtres</BaseButton>
      </div>

      <section v-for="group in groups" :key="group.heading ?? ''" class="mt-10">
        <h2 v-if="group.heading" class="title text-muted text-3xl first-letter:uppercase">
          {{ group.heading }}
        </h2>
        <ul
          v-if="isCompact"
          class="mt-5 grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10"
        >
          <li v-for="entry in group.entries" :key="getKey(entry)" class="min-w-0">
            <EntryCard :entry="entry" :season="entry.seasonNumber" :subtitle="getEntryKind(entry)">
              <p
                v-if="entry.rating"
                class="bg-ground/85 pointer-events-none absolute top-1.5 left-1.5 flex items-center gap-1 rounded-full px-2 text-[0.9375rem] font-bold"
              >
                <Star class="fill-accent text-accent size-3.5" />{{ entry.rating }}
              </p>
            </EntryCard>
          </li>
        </ul>
        <ul v-else class="mt-5 grid gap-x-10 gap-y-8 lg:grid-cols-2">
          <li v-for="entry in group.entries" :key="getKey(entry)" class="min-w-0">
            <DiaryRow :entry="entry" />
          </li>
        </ul>
      </section>
    </LoadState>
  </div>
</template>
