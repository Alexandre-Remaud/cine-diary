<script setup lang="ts">
import { onMounted } from 'vue'
import { useTmdbStore } from '@/stores/tmdbStore'
import Rail from '@/components/TmdbRail.vue'
import { storeToRefs } from 'pinia'

const tmdbStore = useTmdbStore()
const { movieRails, loading, error } = storeToRefs(tmdbStore)

onMounted(async () => {
  await tmdbStore.loadMovieRails()
})
</script>

<template>
  <h1 class="title gutter pt-10 text-7xl md:pt-14 md:text-9xl">Films</h1>
  <div class="flex flex-col gap-10 py-8 md:gap-14">
    <Rail
      v-for="rail in movieRails"
      :key="rail.title"
      :title="rail.title"
      :items="rail.items"
      :loading="loading"
      :error="error"
      :retry="tmdbStore.loadMovieRails"
      :icon="rail.icon"
    />
  </div>
</template>
