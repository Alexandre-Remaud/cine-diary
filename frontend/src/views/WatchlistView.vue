<script setup lang="ts">
import { computed, onMounted } from 'vue'
import BaseButton from '@/components/BaseButton.vue'
import BaseSelect from '@/components/BaseSelect.vue'
import EntryCard from '@/components/EntryCard.vue'
import FilterCount from '@/components/FilterCount.vue'
import ListSearch from '@/components/ListSearch.vue'
import LoadState from '@/components/LoadState.vue'
import PosterActions from '@/components/PosterActions.vue'
import TonightPicker from '@/components/TonightPicker.vue'
import { useListFilters } from '@/composables/useListFilters'
import { useProgressStore } from '@/stores/progressStore'
import { useWatchlistStore } from '@/stores/watchlistStore'
import { filterByTitle, TYPES } from '@/utils/diaryFilters'
import { sortWatchlist, WATCHLIST_SORTS } from '@/utils/watchlistFilters'
import { Search } from '@lucide/vue'

const watchlistStore = useWatchlistStore()
const progressStore = useProgressStore()

// Not before the progress is known: the shows already started would show up, then go away
const entries = computed(() =>
  progressStore.loaded || progressStore.error ? watchlistStore.toWatch : [],
)
const list = computed(() => ({
  entries: entries.value,
  loaded: watchlistStore.loaded && (progressStore.loaded || !!progressStore.error),
  error: watchlistStore.error,
  load: watchlistStore.load,
}))

const { text, useFilter, reset } = useListFilters()
const type = useFilter('type', TYPES)
const sort = useFilter('tri', WATCHLIST_SORTS)

const filtered = computed(() =>
  sortWatchlist(filterByTitle(entries.value, { type: type.value, text: text.value }), sort.value),
)
const isFiltered = computed(() => type.value !== 'all' || !!text.value.trim())

onMounted(() => watchlistStore.load())
</script>

<template>
  <div class="gutter flex flex-1 flex-col pt-10 pb-8 md:pt-14">
    <h1 class="title text-7xl md:text-9xl">À voir</h1>

    <LoadState :store="list">
      <template #empty>
        <p class="text-muted mt-8 max-w-prose text-lg">
          Rien pour l’instant. Ouvrez la fiche d’un film ou d’une série et choisissez «&nbsp;À voir
          plus tard&nbsp;».
        </p>
        <BaseButton to="/recherche" :icon="Search" class="mt-6 self-start">
          Chercher un titre
        </BaseButton>
      </template>

      <TonightPicker />
      <form role="search" class="mt-10 flex flex-wrap gap-2" @submit.prevent>
        <ListSearch v-model="text" label="Chercher un titre dans la liste à voir" />
        <BaseSelect v-model="type" :options="TYPES" aria-label="Type" />
        <BaseSelect v-model="sort" :options="WATCHLIST_SORTS" aria-label="Tri" />
      </form>
      <FilterCount
        v-if="isFiltered"
        :count="filtered.length"
        :total="entries.length"
        @reset="reset"
      />
      <ul class="mt-6 poster-grid">
        <li v-for="entry in filtered" :key="`${entry.mediaType}-${entry.tmdbId}`" class="min-w-0">
          <EntryCard :entry="entry" :subtitle="entry.mediaType === 'movie' ? 'Film' : 'Série'">
            <PosterActions v-bind="entry" pinned />
          </EntryCard>
        </li>
      </ul>
    </LoadState>
  </div>
</template>
