<script setup lang="ts">
import type { TmdbMedia } from '@shared/types/tmdb.d.ts'
import MediaPoster from '@/components/MediaPoster.vue'
import { getRoute, getTitle, getVote, getYear, isMovie } from '@/utils/media'
import { Star } from 'lucide-vue-next'

defineProps<{
  media: TmdbMedia
  showType?: boolean
}>()
</script>

<template>
  <RouterLink :to="getRoute(media)" class="group block rounded-md">
    <MediaPoster
      :path="media.poster_path"
      :title="getTitle(media)"
      class="group-hover:ring-ink ring-2 ring-transparent transition-shadow"
    />
    <p class="mt-3 truncate leading-snug font-semibold">{{ getTitle(media) }}</p>
    <p class="text-muted flex items-center gap-2 text-[0.9375rem]">
      <span v-if="showType">{{ isMovie(media) ? 'Film' : 'Série' }}</span>
      {{ getYear(media) }}
      <span class="flex items-center gap-1">
        <Star class="fill-accent text-accent size-3.5" />{{ getVote(media) }}
      </span>
    </p>
  </RouterLink>
</template>
