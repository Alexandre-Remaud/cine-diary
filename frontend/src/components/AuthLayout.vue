<script setup lang="ts">
import { computed, onMounted } from 'vue'
import MediaPoster from '@/components/MediaPoster.vue'
import { useTmdbStore } from '@/stores/tmdbStore'

defineProps<{
  title: string
}>()

const tmdbStore = useTmdbStore()

const posters = computed(() => {
  const { trendingMovies, trendingTv, topRatedMovies } = tmdbStore.rails
  const paths = [...trendingMovies, ...trendingTv, ...topRatedMovies].map((m) => m.poster_path)
  return [...new Set(paths)].filter((path) => path !== null).slice(0, 20)
})

onMounted(() => {
  if (!posters.value.length) tmdbStore.loadHomeRails()
})
</script>

<template>
  <div class="grid flex-1 lg:grid-cols-2">
    <div class="gutter flex flex-col justify-center py-12">
      <div class="mx-auto w-full max-w-md">
        <h1 class="title mb-8 text-6xl">{{ title }}</h1>
        <slot />
      </div>
    </div>
    <div class="relative -mt-16 hidden overflow-hidden lg:block" aria-hidden="true">
      <div class="absolute -inset-24 grid -rotate-6 grid-cols-4 content-center gap-4">
        <MediaPoster
          v-for="path in posters"
          :key="path"
          :path="path"
          title=""
          class="nth-[4n+2]:translate-y-10 nth-[4n]:translate-y-10"
        />
      </div>
      <div class="from-ground absolute inset-y-0 left-0 w-1/3 bg-linear-to-r to-transparent"></div>
    </div>
  </div>
</template>
