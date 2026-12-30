<script setup lang="ts">
import { onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useDiaryStore } from '@/stores/diaryStore'
import { formatDate } from '@/utils/date'

const diaryStore = useDiaryStore()
const { entries, loading, error } = storeToRefs(diaryStore)

onMounted(() => diaryStore.load())
</script>

<template>
  <div class="mx-auto w-full max-w-4xl space-y-6 py-8">
    <h1 class="text-3xl font-bold">Mon journal</h1>

    <p v-if="loading">Chargement...</p>
    <p v-else-if="error" class="text-red-400">{{ error }}</p>
    <p v-else-if="!entries.length" class="text-gray-400">
      Rien pour l’instant. Ouvrez la fiche d’un film ou d’une série et marquez-le comme vu.
    </p>
    <ul v-else class="space-y-4">
      <li v-for="entry in entries" :key="`${entry.mediaType}-${entry.tmdbId}`">
        <RouterLink
          :to="{ name: 'MediaDetail', params: { type: entry.mediaType, id: entry.tmdbId } }"
          class="flex gap-4 rounded-lg bg-gray-800 p-4 transition-colors hover:bg-gray-700"
        >
          <img
            v-if="entry.posterPath"
            :src="`https://image.tmdb.org/t/p/w154${entry.posterPath}`"
            alt=""
            class="h-28 w-[75px] shrink-0 rounded object-cover"
            loading="lazy"
          />
          <div v-else class="h-28 w-[75px] shrink-0 rounded bg-gray-700"></div>
          <div class="min-w-0 flex-1">
            <h2 class="text-lg font-semibold">{{ entry.title }}</h2>
            <p class="text-sm text-gray-400">
              {{ entry.mediaType === 'movie' ? 'Film' : 'Série' }} • Vu le
              {{ formatDate(entry.watchedAt) }}
            </p>
            <p v-if="entry.comment" class="mt-2 whitespace-pre-line break-words">
              {{ entry.comment }}
            </p>
          </div>
          <p v-if="entry.rating" class="shrink-0 font-semibold">{{ entry.rating }} / 10</p>
        </RouterLink>
      </li>
    </ul>
  </div>
</template>
