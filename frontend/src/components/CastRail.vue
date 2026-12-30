<script setup lang="ts">
import type { TmdbCastMember } from '@shared/types/tmdb.d.ts'
import BaseRail from '@/components/BaseRail.vue'
import MediaPoster from '@/components/MediaPoster.vue'
import { Users } from '@lucide/vue'

defineProps<{
  cast: TmdbCastMember[]
}>()

const getKey = ({ id }: TmdbCastMember) => String(id)
</script>

<template>
  <BaseRail title="Casting" :items="cast" :item-key="getKey" :icon="Users">
    <template #default="{ item }">
      <RouterLink :to="{ name: 'Person', params: { id: item.id } }" class="group block rounded-md">
        <MediaPoster
          :path="item.profilePath"
          :title="item.name"
          class="group-hover:ring-ink ring-2 ring-transparent transition-shadow"
        />
        <p class="mt-3 truncate leading-snug font-semibold" :title="item.name">{{ item.name }}</p>
        <p class="text-muted truncate text-[0.9375rem]" :title="item.character">
          {{ item.character }}
        </p>
      </RouterLink>
    </template>
  </BaseRail>
</template>
