<script setup lang="ts">
import { computed } from 'vue'
import FigureList from '@/components/FigureList.vue'
import type { DiaryEntry } from '@shared/types/diary.d.ts'
import { formatAverage, getSummary } from '@/utils/diaryStats'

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
      value: formatAverage(averageRating),
    },
  ]
})
</script>

<template>
  <FigureList :figures="figures" />
</template>
