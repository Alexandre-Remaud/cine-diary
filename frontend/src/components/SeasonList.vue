<script setup lang="ts">
import { computed } from 'vue'
import type { TmdbTvSeason, TmdbTvShow } from '@shared/types/tmdb.d.ts'
import SeasonItem from '@/components/SeasonItem.vue'

const props = defineProps<{
  show: TmdbTvShow
  seasons: TmdbTvSeason[]
  linkedSeason?: number | null
}>()

// Season 0 holds the special episodes: TMDB lists it first
const sortedSeasons = computed(() => [
  ...props.seasons.filter((season) => season.season_number > 0),
  ...props.seasons.filter((season) => season.season_number === 0),
])
</script>

<template>
  <section class="gutter py-8">
    <h2 class="title text-4xl md:text-5xl">Saisons et épisodes</h2>
    <ul class="divide-line border-line mt-5 divide-y border-y">
      <SeasonItem
        v-for="season in sortedSeasons"
        :key="season.id"
        :show="show"
        :season="season"
        :linked="season.season_number === linkedSeason"
      />
    </ul>
  </section>
</template>
