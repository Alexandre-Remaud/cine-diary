<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import BaseButton from '@/components/BaseButton.vue'
import BaseSelect from '@/components/BaseSelect.vue'
import EntryCard from '@/components/EntryCard.vue'
import FilterCount from '@/components/FilterCount.vue'
import ListSearch from '@/components/ListSearch.vue'
import LoadState from '@/components/LoadState.vue'
import PosterActions from '@/components/PosterActions.vue'
import TonightPicker from '@/components/TonightPicker.vue'
import { useListFilters } from '@/composables/useListFilters'
import { useWatchlistStore } from '@/stores/watchlistStore'
import { filterByTitle, TYPES } from '@/utils/diaryFilters'
import { sortWatchlist, WATCHLIST_SORTS } from '@/utils/watchlistFilters'
import { Search } from '@lucide/vue'

const watchlistStore = useWatchlistStore()
const { entries } = storeToRefs(watchlistStore)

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

    <LoadState :store="watchlistStore">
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
      <ul
        class="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 lg:gap-x-5 xl:grid-cols-6"
      >
        <li v-for="entry in filtered" :key="`${entry.mediaType}-${entry.tmdbId}`" class="min-w-0">
          <EntryCard :entry="entry" :subtitle="entry.mediaType === 'movie' ? 'Film' : 'Série'">
            <PosterActions v-bind="entry" pinned />
          </EntryCard>
        </li>
      </ul>
    </LoadState>
  </div>
</template>
