<script setup lang="ts">
import { computed } from 'vue'
import type { DiaryEntry } from '@shared/types/diary.d.ts'
import { getSummary } from '@/utils/diaryStats'

const props = defineProps<{
  entries: DiaryEntry[]
}>()

const figures = computed(() => {
  const { movies, shows, seasons, rewatched, averageRating } = getSummary(props.entries)
  return [
    { label: movies > 1 ? 'Films' : 'Film', value: movies },
    { label: shows > 1 ? 'Séries' : 'Série', value: shows },
    { label: seasons > 1 ? 'Saisons' : 'Saison', value: seasons },
    { label: rewatched > 1 ? 'Titres revus' : 'Titre revu', value: rewatched },
    {
      label: 'Note moyenne',
      value: averageRating?.toLocaleString('fr-FR', { maximumFractionDigits: 1 }) ?? '—',
    },
  ]
})
</script>

<template>
  <dl class="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
    <div v-for="{ label, value } in figures" :key="label" class="flex flex-col-reverse">
      <dt class="text-muted mt-1">{{ label }}</dt>
      <dd class="title text-6xl">{{ value }}</dd>
    </div>
  </dl>
</template>
