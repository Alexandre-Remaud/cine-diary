<script setup lang="ts">
import { onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useAuthStore } from '@/stores/authStore'
import { useDiaryStore } from '@/stores/diaryStore'
import { useTmdbStore } from '@/stores/tmdbStore'
import DiaryPanel from '@/components/DiaryPanel.vue'
import MediaDetail from '@/components/MediaDetail.vue'
import Rail from '@/components/TmdbRail.vue'
import WatchlistButton from '@/components/WatchlistButton.vue'

const props = defineProps<{
  id: number
  type: 'movie' | 'tv'
}>()

const authStore = useAuthStore()
const diaryStore = useDiaryStore()
const tmdbStore = useTmdbStore()
const { recommendationsRail, loadingRecommendations, error } = storeToRefs(tmdbStore)

onMounted(async () => {
  if (authStore.isAuthenticated) diaryStore.load()
  await tmdbStore.loadMediaDetail(props.id, props.type)
})
</script>

<template>
  <MediaDetail :media="tmdbStore.currentMedia" :loading="tmdbStore.loadingDetail">
    <div v-if="tmdbStore.currentMedia" class="flex flex-wrap items-end gap-3">
      <DiaryPanel :media="tmdbStore.currentMedia" class="only:w-full" />
      <WatchlistButton :media="tmdbStore.currentMedia" />
    </div>
  </MediaDetail>
  <div v-if="recommendationsRail.length" class="py-8">
    <Rail
      v-for="rail in recommendationsRail"
      :key="rail.title"
      :title="rail.title"
      :items="rail.items"
      :loading="loadingRecommendations"
      :error="error"
      :icon="rail.icon"
    />
  </div>
</template>
