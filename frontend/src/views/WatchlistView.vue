<script setup lang="ts">
import { onMounted, ref } from 'vue'
import type { AxiosError } from 'axios'
import { storeToRefs } from 'pinia'
import type { WatchlistEntry } from '@shared/types/watchlist.d.ts'
import MediaPoster from '@/components/MediaPoster.vue'
import { useUiStore } from '@/stores/uiStore'
import { useWatchlistStore } from '@/stores/watchlistStore'
import { X } from '@lucide/vue'

const uiStore = useUiStore()
const watchlistStore = useWatchlistStore()
const { entries, loading, error } = storeToRefs(watchlistStore)
const removing = ref(false)

const remove = async ({ mediaType, tmdbId, title }: WatchlistEntry) => {
  removing.value = true
  try {
    await watchlistStore.remove(mediaType, tmdbId)
    uiStore.addToast('success', `« ${title} » retiré de la liste`)
  } catch (e) {
    // The axios plugin already shows a toast when the server answered
    if (!(e as AxiosError).response) uiStore.addToast('error', 'Erreur lors de l’enregistrement')
  } finally {
    removing.value = false
  }
}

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
        <button
          type="button"
          class="bg-ground/80 hover:bg-ground absolute top-2 right-2 flex size-11 items-center justify-center rounded-full transition-colors"
          :disabled="removing"
          :aria-label="`Retirer ${entry.title} de la liste`"
          @click="remove(entry)"
        >
          <X class="size-5" />
        </button>
      </li>
    </ul>
  </div>
</template>
