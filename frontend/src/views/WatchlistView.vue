<script setup lang="ts">
import { onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import MediaPoster from '@/components/MediaPoster.vue'
import PosterActions from '@/components/PosterActions.vue'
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
      Rien pour l’instant. Ouvrez la fiche d’un film ou d’une série et choisissez « À voir plus tard
      ».
    </p>
    <ul
      v-else
      class="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 lg:gap-x-5 xl:grid-cols-6"
    >
      <li
        v-for="entry in entries"
        :key="`${entry.mediaType}-${entry.tmdbId}`"
        class="relative min-w-0"
      >
        <RouterLink
          :to="{ name: 'MediaDetail', params: { type: entry.mediaType, id: entry.tmdbId } }"
          class="group block rounded-md"
        >
          <MediaPoster
            :path="entry.posterPath"
            :title="entry.title"
            class="group-hover:ring-ink ring-2 ring-transparent transition-shadow"
          />
          <p class="mt-3 truncate leading-snug font-semibold">{{ entry.title }}</p>
          <p class="text-muted text-[0.9375rem]">
            {{ entry.mediaType === 'movie' ? 'Film' : 'Série' }}
          </p>
        </RouterLink>
        <PosterActions
          :media-type="entry.mediaType"
          :tmdb-id="entry.tmdbId"
          :title="entry.title"
          :poster-path="entry.posterPath"
          pinned
        />
      </li>
    </ul>
  </div>
</template>
