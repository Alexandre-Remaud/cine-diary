<script setup lang="ts">
import type { Component } from 'vue'
import type { TmdbMedia } from '@shared/types/tmdb.d.ts'
import BaseRail from '@/components/BaseRail.vue'
import MediaCard from '@/components/MediaCard.vue'
import { getMediaKey } from '@/utils/media'

defineProps<{
  title: string
  items: TmdbMedia[]
  loading?: boolean
  error?: string | null
  icon?: Component
  retry?: () => void
}>()
</script>

<template>
  <BaseRail v-slot="{ item }" v-bind="$props" :item-key="getMediaKey">
    <MediaCard :media="item" />
  </BaseRail>
</template>
