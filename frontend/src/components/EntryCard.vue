<script setup lang="ts">
import type { DiaryMediaType } from '@shared/types/diary.d.ts'
import MediaPoster from '@/components/MediaPoster.vue'
import { getEntryRoute } from '@/utils/media'

// A title saved by the user. The default slot goes over the poster, next to the link.
defineProps<{
  entry: { mediaType: DiaryMediaType; tmdbId: number; title: string; posterPath: string | null }
  subtitle: string
  // Opens the page on this season
  season?: number | null
}>()
</script>

<template>
  <div class="group/card relative">
    <RouterLink :to="getEntryRoute(entry, season)" class="group block rounded-md">
      <MediaPoster
        :path="entry.posterPath"
        :title="entry.title"
        class="group-hover:ring-ink ring-2 ring-transparent transition-shadow"
      />
      <p class="mt-3 truncate leading-snug font-semibold" :title="entry.title">{{ entry.title }}</p>
      <p class="text-muted line-clamp-2 text-[0.9375rem] leading-snug">{{ subtitle }}</p>
    </RouterLink>
    <slot />
  </div>
</template>
