<script setup lang="ts">
import { computed, onMounted } from 'vue'
import type { TmdbMedia } from '@shared/types/tmdb.d.ts'
import BaseButton from '@/components/BaseButton.vue'
import { useSaving } from '@/composables/useSaving'
import { useAuthStore } from '@/stores/authStore'
import { useDiaryStore } from '@/stores/diaryStore'
import { useProgressStore } from '@/stores/progressStore'
import { useWatchlistStore } from '@/stores/watchlistStore'
import { getTitle, isMovie } from '@/utils/media'
import { BookmarkCheck, BookmarkPlus } from '@lucide/vue'

const props = defineProps<{
  media: TmdbMedia
}>()

const authStore = useAuthStore()
const diaryStore = useDiaryStore()
const progressStore = useProgressStore()
const watchlistStore = useWatchlistStore()

const mediaType = computed(() => (isMovie(props.media) ? 'movie' : 'tv'))
const isListed = computed(() => watchlistStore.includes(mediaType.value, props.media.id))
const isWatched = computed(
  () =>
    !!diaryStore.findEntry({
      mediaType: mediaType.value,
      tmdbId: props.media.id,
      seasonNumber: null,
    }),
)
const isStarted = computed(
  () => mediaType.value === 'tv' && progressStore.isStarted(props.media.id),
)
const isReady = computed(
  () =>
    authStore.isAuthenticated &&
    (!diaryStore.loading || diaryStore.loaded) &&
    (!watchlistStore.loading || watchlistStore.loaded) &&
    !watchlistStore.error,
)
const { saving, run } = useSaving()

const add = () =>
  watchlistStore.add({
    mediaType: mediaType.value,
    tmdbId: props.media.id,
    title: getTitle(props.media),
    posterPath: props.media.poster_path,
  })

const toggle = () =>
  isListed.value
    ? run(() => watchlistStore.remove(mediaType.value, props.media.id), 'Retiré de la liste à voir')
    : run(add, 'Ajouté à la liste à voir')

onMounted(() => {
  if (authStore.isAuthenticated) watchlistStore.load()
})
</script>

<template>
  <BaseButton
    v-if="isReady && !isWatched && !isStarted"
    :variant="isListed ? 'secondary' : 'ghost'"
    size="lg"
    :icon="isListed ? BookmarkCheck : BookmarkPlus"
    :loading="saving"
    :aria-pressed="isListed"
    @click="toggle"
  >
    {{ isListed ? 'Dans ma liste à voir' : 'À voir plus tard' }}
  </BaseButton>
</template>
