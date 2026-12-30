<script setup lang="ts">
import type { TmdbMedia } from '@shared/types/tmdb.d.ts'
import BaseButton from '@/components/BaseButton.vue'
import MediaBackdrop from '@/components/MediaBackdrop.vue'
import { getRoute, getTitle, getVote, getYear } from '@/utils/media'
import { Star } from '@lucide/vue'

defineProps<{
  media: TmdbMedia
}>()
</script>

<template>
  <section
    class="gutter relative isolate -mt-14 flex min-h-[72svh] items-end pt-32 pb-10 md:-mt-16 md:min-h-[78svh] md:pb-16"
  >
    <MediaBackdrop :media="media" />
    <div class="max-w-2xl">
      <h1 class="title text-6xl md:text-8xl">{{ getTitle(media) }}</h1>
      <p class="mt-4 flex items-center gap-3 font-semibold">
        {{ getYear(media) }}
        <span v-if="getVote(media)" class="flex items-center gap-1.5">
          <Star class="fill-accent text-accent size-4" />{{ getVote(media) }}
        </span>
      </p>
      <p class="mt-3 line-clamp-3 text-lg md:line-clamp-4">{{ media.overview }}</p>
      <BaseButton :to="getRoute(media)" size="lg" class="mt-6">Voir la fiche</BaseButton>
    </div>
  </section>
</template>
