<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import type { DiaryEntry } from '@shared/types/diary.d.ts'
import BaseButton from '@/components/BaseButton.vue'
import BaseSelect from '@/components/BaseSelect.vue'
import DiaryRow from '@/components/DiaryRow.vue'
import EntryCard from '@/components/EntryCard.vue'
import FilterCount from '@/components/FilterCount.vue'
import ListSearch from '@/components/ListSearch.vue'
import LoadState from '@/components/LoadState.vue'
import { useListFilters } from '@/composables/useListFilters'
import { useDiaryStore } from '@/stores/diaryStore'
import { useProgressStore } from '@/stores/progressStore'
import {
  DIARY_TYPES,
  filterByTitle,
  filterEntries,
  groupEntries,
  RATINGS,
  SORTS,
  TYPES,
} from '@/utils/diaryFilters'
import { getEntryKind, getStopLabel } from '@/utils/media'
import { ChartColumn, FileUp, LayoutGrid, List, Search, Star } from '@lucide/vue'

const VIEW_KEY = 'diary-view'

const diaryStore = useDiaryStore()
const progressStore = useProgressStore()
const { entries } = storeToRefs(diaryStore)
// A show can be abandoned before anything is in the diary
const list = computed(() => ({
  entries: [...entries.value, ...progressStore.abandoned],
  loaded: diaryStore.loaded,
  error: diaryStore.error,
  load: diaryStore.load,
}))

const { text, useFilter, reset } = useListFilters()
const type = useFilter('type', DIARY_TYPES)
const rating = useFilter('note', RATINGS)
const sort = useFilter('tri', SORTS)

const isCompact = ref(window.localStorage?.getItem(VIEW_KEY) === 'compact')
watch(isCompact, (value) => window.localStorage?.setItem(VIEW_KEY, value ? 'compact' : 'list'))

const isAbandoned = computed(() => type.value === 'abandoned')
const types = computed(() =>
  progressStore.abandoned.length || isAbandoned.value ? DIARY_TYPES : TYPES,
)
const abandoned = computed(() =>
  filterByTitle(
    progressStore.abandoned.map((show) => ({ ...show, mediaType: 'tv' as const })),
    { type: 'all', text: text.value },
  ),
)

const filtered = computed(() =>
  type.value === 'abandoned'
    ? []
    : filterEntries(entries.value, { type: type.value, rating: rating.value, text: text.value }),
)
const groups = computed(() => groupEntries(filtered.value, sort.value))
const isFiltered = computed(
  () => type.value !== 'all' || rating.value !== 'all' || !!text.value.trim(),
)

const getKey = ({ mediaType, tmdbId, seasonNumber }: DiaryEntry) =>
  `${mediaType}-${tmdbId}-${seasonNumber}`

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

    <LoadState :store="list">
      <template #empty>
        <p class="text-muted mt-8 max-w-prose text-lg">
          Rien pour l’instant. Ouvrez la fiche d’un film ou d’une série et marquez-le comme vu.
        </p>
        <div class="mt-6 flex flex-wrap gap-3">
          <BaseButton to="/recherche" :icon="Search">Chercher un titre</BaseButton>
          <BaseButton to="/importer" variant="secondary" :icon="FileUp">
            Importer de Letterboxd ou Trakt
          </BaseButton>
        </div>
      </template>

      <form role="search" class="mt-8 flex flex-wrap gap-2" @submit.prevent>
        <ListSearch v-model="text" label="Chercher un titre dans le journal" />
        <BaseSelect v-model="type" :options="types" aria-label="Type" />
        <template v-if="!isAbandoned">
          <BaseSelect v-model="rating" :options="RATINGS" aria-label="Note" />
          <BaseSelect v-model="sort" :options="SORTS" aria-label="Tri" />
        </template>
        <button
          v-if="!isAbandoned"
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

      <FilterCount
        v-if="isFiltered"
        :count="isAbandoned ? abandoned.length : filtered.length"
        :total="isAbandoned ? progressStore.abandoned.length : entries.length"
        @reset="reset"
      />

      <ul v-if="isAbandoned" class="poster-grid mt-6">
        <li v-for="show in abandoned" :key="show.tmdbId" class="min-w-0">
          <EntryCard :entry="show" :subtitle="getStopLabel(show)" />
        </li>
      </ul>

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
