<script setup lang="ts">
import { imageUrl } from '@/utils/media'

withDefaults(
  defineProps<{
    path: string | null
    title: string
    size?: 'w154' | 'w185' | 'w342' | 'w500'
    alt?: string
  }>(),
  { size: 'w342', alt: '' },
)
</script>

<template>
  <div class="bg-raised relative aspect-2/3 overflow-hidden rounded-md">
    <img
      v-if="path"
      :src="imageUrl(path, size)"
      :alt="alt"
      class="size-full object-cover"
      loading="lazy"
    />
    <p
      v-else
      class="title text-muted flex size-full items-center justify-center p-3 text-center text-2xl"
    >
      {{ title }}
    </p>
  </div>
</template>
