<script setup lang="ts">
import { computed } from 'vue'
import type { TmdbMedia } from '@shared/types/tmdb.d.ts'
import { imageUrl } from '@/utils/media'

const props = defineProps<{
  media: Pick<TmdbMedia, 'backdrop_path' | 'poster_path'>
}>()

const image = computed(() => {
  const { backdrop_path: backdrop, poster_path: poster } = props.media
  if (backdrop) return imageUrl(backdrop, 'w1280')
  return poster ? imageUrl(poster, 'w500') : null
})
</script>

<template>
  <div class="absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
    <img
      v-if="image"
      :src="image"
      alt=""
      class="size-full object-cover object-[50%_20%]"
      :class="{ 'scale-110 opacity-60 blur-2xl': !media.backdrop_path }"
    />
    <div
      class="from-ground via-ground/70 md:via-ground/50 absolute inset-0 bg-linear-to-t to-transparent"
    ></div>
    <div
      class="from-ground/90 via-ground/30 absolute inset-0 hidden bg-linear-to-r to-transparent md:block"
    ></div>
  </div>
</template>
