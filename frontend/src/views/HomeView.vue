<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useTmdbStore } from '@/stores/tmdbStore'
import MediaHero from '@/components/MediaHero.vue'
import Rail from '@/components/TmdbRail.vue'
import { storeToRefs } from 'pinia'

const tmdbStore = useTmdbStore()
const { homeRails, loading, error } = storeToRefs(tmdbStore)
const featured = computed(() => tmdbStore.rails.trendingMovies[0])

onMounted(async () => {
  await tmdbStore.loadHomeRails()
})
</script>

<template>
  <MediaHero v-if="featured" :media="featured" />
  <div class="flex flex-col gap-10 py-8 md:gap-14">
    <Rail
      v-for="rail in homeRails"
      :key="rail.title"
      :title="rail.title"
      :items="rail.items"
      :loading="loading"
      :error="error"
      :icon="rail.icon"
    />
  </div>
</template>
