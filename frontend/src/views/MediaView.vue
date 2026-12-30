<script setup lang="ts">
import { useRoute } from 'vue-router'
import { onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useAuthStore } from '@/stores/authStore'
import { useDiaryStore } from '@/stores/diaryStore'
import { useTmdbStore } from '@/stores/tmdbStore'
import DiaryPanel from '@/components/DiaryPanel.vue'
import MediaDetail from '@/components/MediaDetail.vue'
import Rail from '@/components/TmdbRail.vue'

const route = useRoute()
const authStore = useAuthStore()
const diaryStore = useDiaryStore()
const tmdbStore = useTmdbStore()
const { recommendationsRail, loadingRecommendations, error } = storeToRefs(tmdbStore)
const mediaId = Number(route.params.id)
const mediaType = route.params.type as 'movie' | 'tv'

onMounted(async () => {
  if (authStore.isAuthenticated) diaryStore.load()
  await tmdbStore.loadMediaDetail(mediaId, mediaType)
})
</script>

<template>
  <div class="flex flex-1 flex-col items-center justify-center">
    <MediaDetail :media="tmdbStore.currentMedia" :loading="tmdbStore.loadingDetail">
      <DiaryPanel v-if="tmdbStore.currentMedia" :media="tmdbStore.currentMedia" />
    </MediaDetail>
  </div>
  <div class="w-full space-y-8 py-8" v-if="recommendationsRail.length">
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
