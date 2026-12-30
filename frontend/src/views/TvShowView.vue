<script setup lang="ts">
import { useTmdbStore } from '@/stores/tmdbStore'
import Rail from '@/components/TmdbRail.vue'
import GenreCatalogue from '@/components/GenreCatalogue.vue'
import { storeToRefs } from 'pinia'

const tmdbStore = useTmdbStore()
const { tvShowRails, loading, error } = storeToRefs(tmdbStore)
</script>

<template>
  <h1 class="title gutter pt-10 text-7xl md:pt-14 md:text-9xl">Séries</h1>
  <GenreCatalogue type="tv" :load-rails="tmdbStore.loadTvShowRails">
    <div class="flex flex-col gap-10 py-8 md:gap-14">
      <Rail
        v-for="rail in tvShowRails"
        :key="rail.title"
        :title="rail.title"
        :items="rail.items"
        :loading="loading"
        :error="error"
        :retry="tmdbStore.loadTvShowRails"
        :icon="rail.icon"
      />
    </div>
  </GenreCatalogue>
</template>
