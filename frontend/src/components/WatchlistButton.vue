<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import type { AxiosError } from 'axios'
import type { TmdbMedia } from '@shared/types/tmdb.d.ts'
import BaseButton from '@/components/BaseButton.vue'
import { useAuthStore } from '@/stores/authStore'
import { useDiaryStore } from '@/stores/diaryStore'
import { useUiStore } from '@/stores/uiStore'
import { useWatchlistStore } from '@/stores/watchlistStore'
import { getTitle, isMovie } from '@/utils/media'
import { BookmarkCheck, BookmarkPlus } from 'lucide-vue-next'

const props = defineProps<{
  media: TmdbMedia
}>()

const authStore = useAuthStore()
const diaryStore = useDiaryStore()
const uiStore = useUiStore()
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
const isReady = computed(
  () =>
    authStore.isAuthenticated &&
    !diaryStore.loading &&
    !watchlistStore.loading &&
    !watchlistStore.error,
)
const saving = ref(false)

const toggle = async () => {
  saving.value = true
  try {
    if (isListed.value) {
      await watchlistStore.remove(mediaType.value, props.media.id)
      uiStore.addToast('success', 'Retiré de la liste à voir')
    } else {
      await watchlistStore.add({
        mediaType: mediaType.value,
        tmdbId: props.media.id,
        title: getTitle(props.media),
        posterPath: props.media.poster_path,
      })
      uiStore.addToast('success', 'Ajouté à la liste à voir')
    }
  } catch (e) {
    // The axios plugin already shows a toast when the server answered
    if (!(e as AxiosError).response) uiStore.addToast('error', 'Erreur lors de l’enregistrement')
  } finally {
    saving.value = false
  }
}

watch(isWatched, (watched) => {
  if (watched) watchlistStore.forget(mediaType.value, props.media.id)
})

onMounted(() => {
  if (authStore.isAuthenticated) watchlistStore.load()
})
</script>

<template>
  <BaseButton
    v-if="isReady && !isWatched"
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
