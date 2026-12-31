<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/authStore'
import { useDiaryStore } from '@/stores/diaryStore'
import { useProgressStore } from '@/stores/progressStore'
import { useTmdbStore } from '@/stores/tmdbStore'
import CastRail from '@/components/CastRail.vue'
import BaseButton from '@/components/BaseButton.vue'
import DiaryPanel from '@/components/DiaryPanel.vue'
import MediaDetail from '@/components/MediaDetail.vue'
import SeasonList from '@/components/SeasonList.vue'
import Rail from '@/components/TmdbRail.vue'
import ShowFollowing from '@/components/ShowFollowing.vue'
import WatchProviders from '@/components/WatchProviders.vue'
import WatchlistButton from '@/components/WatchlistButton.vue'
import { usePageTitle } from '@/composables/usePageTitle'
import { getTitle, isMovie } from '@/utils/media'
import { Play } from '@lucide/vue'

const props = defineProps<{
  id: number
  type: 'movie' | 'tv'
}>()

const authStore = useAuthStore()
const diaryStore = useDiaryStore()
const progressStore = useProgressStore()
const tmdbStore = useTmdbStore()
const { recommendationsRail, error } = storeToRefs(tmdbStore)

const route = useRoute()
// Read once: the season then stays as the user leaves it
const linkedSeason = route.query.saison ? Number(route.query.saison) : null

const show = computed(() => {
  const media = tmdbStore.currentMedia
  return media && !isMovie(media) && !tmdbStore.loadingDetail ? media : null
})

// Not once mounted: a title already seen must be there from the first render, for its scroll
tmdbStore.loadMediaDetail(props.id, props.type)
usePageTitle(() => tmdbStore.currentMedia && getTitle(tmdbStore.currentMedia))

onMounted(() => {
  if (authStore.isAuthenticated) {
    diaryStore.load()
    if (props.type === 'tv') progressStore.load()
  }
})
</script>

<template>
  <MediaDetail
    :media="tmdbStore.currentMedia"
    :loading="tmdbStore.loadingDetail"
    :error="error"
    @retry="tmdbStore.loadMediaDetail(id, type)"
  >
    <template v-if="tmdbStore.currentMedia" #watch>
      <div class="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3">
        <BaseButton
          v-if="tmdbStore.currentMedia.trailerUrl"
          :href="tmdbStore.currentMedia.trailerUrl"
          variant="secondary"
          :icon="Play"
        >
          Bande-annonce
        </BaseButton>
        <WatchProviders :providers="tmdbStore.currentMedia.watchProviders" />
      </div>
    </template>
    <div v-if="tmdbStore.currentMedia" class="flex flex-wrap items-end gap-3">
      <DiaryPanel :media="tmdbStore.currentMedia" />
      <WatchlistButton :media="tmdbStore.currentMedia" />
      <ShowFollowing v-if="type === 'tv'" :tmdb-id="id" />
    </div>
  </MediaDetail>
  <SeasonList
    v-if="show?.seasons?.length"
    :show="show"
    :seasons="show.seasons"
    :linked-season="linkedSeason"
  />
  <CastRail
    v-if="tmdbStore.currentMedia?.cast?.length"
    class="pt-8"
    :cast="tmdbStore.currentMedia.cast"
  />
  <div v-if="recommendationsRail.length" class="py-8">
    <Rail
      v-for="rail in recommendationsRail"
      :key="rail.title"
      :title="rail.title"
      :items="rail.items"
      :error="error"
      :icon="rail.icon"
    />
  </div>
</template>
