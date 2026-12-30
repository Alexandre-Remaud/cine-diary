<script setup lang="ts">
import { onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import EntryCard from '@/components/EntryCard.vue'
import PosterActions from '@/components/PosterActions.vue'
import TonightPicker from '@/components/TonightPicker.vue'
import { useWatchlistStore } from '@/stores/watchlistStore'

const watchlistStore = useWatchlistStore()
const { entries, loading, error } = storeToRefs(watchlistStore)

onMounted(() => watchlistStore.load())
</script>

<template>
  <div class="gutter flex flex-1 flex-col pt-10 pb-8 md:pt-14">
    <h1 class="title text-7xl md:text-9xl">À voir</h1>

    <p v-if="loading && !entries.length" class="text-muted mt-8 animate-pulse">Chargement...</p>
    <p v-else-if="error" class="text-danger mt-8">{{ error }}</p>
    <p v-else-if="!entries.length" class="text-muted mt-8 max-w-prose text-lg">
      Rien pour l’instant. Ouvrez la fiche d’un film ou d’une série et choisissez «&nbsp;À voir plus
      tard&nbsp;».
    </p>
    <template v-else>
      <TonightPicker />
      <ul
        class="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 lg:gap-x-5 xl:grid-cols-6"
      >
        <li v-for="entry in entries" :key="`${entry.mediaType}-${entry.tmdbId}`" class="min-w-0">
          <EntryCard :entry="entry" :subtitle="entry.mediaType === 'movie' ? 'Film' : 'Série'">
            <PosterActions v-bind="entry" pinned />
          </EntryCard>
        </li>
      </ul>
    </template>
  </div>
</template>
