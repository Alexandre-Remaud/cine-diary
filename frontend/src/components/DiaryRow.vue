<script setup lang="ts">
import type { DiaryEntry } from '@shared/types/diary.d.ts'
import MediaPoster from '@/components/MediaPoster.vue'
import { formatDate } from '@/utils/date'
import { getEntryKind } from '@/utils/media'
import { Star } from '@lucide/vue'

defineProps<{
  entry: DiaryEntry
}>()
</script>

<template>
  <RouterLink
    :to="{ name: 'MediaDetail', params: { type: entry.mediaType, id: entry.tmdbId } }"
    class="group flex gap-5 rounded-md"
  >
    <MediaPoster
      :path="entry.posterPath"
      :title="entry.title"
      class="group-hover:ring-ink w-28 shrink-0 self-start ring-2 ring-transparent transition-shadow md:w-40"
    />
    <div class="min-w-0 flex-1">
      <h3 class="title text-4xl md:text-5xl">{{ entry.title }}</h3>
      <p class="mt-2 font-semibold">{{ getEntryKind(entry) }}</p>
      <p v-if="entry.lastWatchedAt" class="text-muted">
        <template v-if="entry.firstWatchedAt === entry.lastWatchedAt">
          Visionnage le {{ formatDate(entry.lastWatchedAt) }}
        </template>
        <template v-else>
          Dernier visionnage le {{ formatDate(entry.lastWatchedAt) }}<br />
          <template v-if="entry.firstWatchedAt">
            Premier visionnage le {{ formatDate(entry.firstWatchedAt) }}
          </template>
          <template v-else>Date du premier visionnage inconnue</template>
        </template>
      </p>
      <p v-if="entry.rating" class="mt-2 flex items-center gap-1.5 text-lg font-bold">
        <Star class="fill-accent text-accent size-5" />{{ entry.rating }} / 10
      </p>
      <p v-if="entry.comment" class="mt-3 break-words whitespace-pre-line">
        {{ entry.comment }}
      </p>
    </div>
  </RouterLink>
</template>
