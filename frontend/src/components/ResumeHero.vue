<script setup lang="ts">
import { computed } from 'vue'
import type { ProgressEntry } from '@shared/types/progress.d.ts'
import BaseButton from '@/components/BaseButton.vue'
import MediaBackdrop from '@/components/MediaBackdrop.vue'
import { useNextEpisode } from '@/composables/useNextEpisode'
import { Check } from '@lucide/vue'

const props = defineProps<{
  entry: ProgressEntry
}>()

const { saving, watchNext } = useNextEpisode()

const images = computed(() => ({
  backdrop_path: props.entry.backdropPath,
  poster_path: props.entry.posterPath,
}))
</script>

<template>
  <section
    class="gutter relative isolate -mt-14 flex min-h-[72svh] items-end pt-32 pb-10 md:-mt-16 md:min-h-[78svh] md:pb-16"
  >
    <MediaBackdrop :media="images" />
    <div class="max-w-2xl">
      <p class="text-xl font-semibold">À suivre</p>
      <h1 class="title mt-2 text-6xl md:text-8xl">{{ entry.title }}</h1>
      <p v-if="entry.next" class="mt-4 text-lg font-semibold">
        Saison {{ entry.next.seasonNumber }}, épisode {{ entry.next.episodeNumber }}&nbsp;:
        {{ entry.next.name }}
      </p>
      <div class="mt-6 flex flex-wrap gap-3">
        <BaseButton size="lg" :icon="Check" :loading="saving" @click="watchNext(entry)">
          Épisode vu
        </BaseButton>
        <BaseButton
          :to="{ name: 'MediaDetail', params: { type: 'tv', id: entry.tmdbId } }"
          variant="ghost"
          size="lg"
        >
          Voir la fiche
        </BaseButton>
      </div>
    </div>
  </section>
</template>
