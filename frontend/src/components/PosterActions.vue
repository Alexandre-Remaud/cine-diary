<script setup lang="ts">
import { computed, ref } from 'vue'
import type { DiaryMediaType } from '@shared/types/diary.d.ts'
import { useSaving } from '@/composables/useSaving'
import { useAuthStore } from '@/stores/authStore'
import { useDiaryStore } from '@/stores/diaryStore'
import { useProgressStore } from '@/stores/progressStore'
import { useWatchlistStore } from '@/stores/watchlistStore'
import { Bookmark, BookmarkCheck, BookmarkPlus, CirclePause, Eye, Plus, Tv } from '@lucide/vue'

// The entries of the stores are passed whole
defineOptions({ inheritAttrs: false })

const props = defineProps<{
  mediaType: DiaryMediaType
  tmdbId: number
  title: string
  posterPath: string | null
  // Always shows the buttons, and no badge: for the watchlist itself
  pinned?: boolean
}>()

const authStore = useAuthStore()
const diaryStore = useDiaryStore()
const progressStore = useProgressStore()
const watchlistStore = useWatchlistStore()
const { saving, run } = useSaving()

const isReady = computed(
  () => authStore.isAuthenticated && diaryStore.loaded && watchlistStore.loaded,
)
const entry = computed(() =>
  diaryStore.findEntry({
    mediaType: props.mediaType,
    tmdbId: props.tmdbId,
    seasonNumber: null,
  }),
)
const seasonCount = computed(
  () =>
    diaryStore.entries.filter(
      ({ mediaType, tmdbId, seasonNumber }) =>
        mediaType === props.mediaType && tmdbId === props.tmdbId && seasonNumber !== null,
    ).length,
)
const progress = computed(() =>
  props.mediaType === 'tv' ? progressStore.findEntry(props.tmdbId) : undefined,
)
const isStarted = computed(() => props.mediaType === 'tv' && progressStore.isStarted(props.tmdbId))
const isListed = computed(() => watchlistStore.includes(props.mediaType, props.tmdbId))

const badge = computed(() => {
  if (props.pinned) return null
  if (entry.value) {
    const { rating } = entry.value
    return {
      icon: Eye,
      text: rating ? `${rating}/10` : 'Vu',
      label: rating ? 'Vu, ma note\u00a0:' : '',
    }
  }
  if (progress.value?.status === 'abandoned') {
    return { icon: CirclePause, text: 'Abandonnée', label: '' }
  }
  if (seasonCount.value) {
    const text = seasonCount.value > 1 ? `${seasonCount.value} saisons` : '1 saison'
    return { icon: Eye, text, label: 'Vu\u00a0:' }
  }
  // Followed episode by episode, without anything in the diary
  if (progress.value) {
    return progress.value.status === 'finished'
      ? { icon: Eye, text: 'Vu', label: '' }
      : { icon: Tv, text: 'En cours', label: '' }
  }
  return isListed.value ? { icon: Bookmark, text: 'À voir', label: '' } : null
})

// Only matters without a mouse, which has no hover to reveal the buttons
const open = ref(false)

const media = computed(() => ({
  mediaType: props.mediaType,
  tmdbId: props.tmdbId,
  title: props.title,
  posterPath: props.posterPath,
}))

const markAsWatched = async () => {
  const item = media.value
  const target = { ...item, seasonNumber: null }
  const wasListed = isListed.value
  const previous = progress.value
  // A title marked as watched leaves the watchlist and the shows in progress: both come back
  const undo = async () => {
    await diaryStore.remove(target)
    if (wasListed) await watchlistStore.add(item)
    if (previous) await progressStore.restore(previous)
  }
  const message = `«\u00a0${props.title}\u00a0» ajouté au journal`
  if (await run(() => diaryStore.save(target), message, undo)) open.value = false
}

const toggleWatchlist = async () => {
  const item = media.value
  const done = isListed.value
    ? await run(
        () => watchlistStore.remove(props.mediaType, props.tmdbId),
        `«\u00a0${props.title}\u00a0» retiré de la liste à voir`,
        () => watchlistStore.add(item),
      )
    : await run(
        () => watchlistStore.add(media.value),
        `«\u00a0${props.title}\u00a0» ajouté à la liste à voir`,
      )
  if (done) open.value = false
}

const buttonClasses =
  'bg-ground/85 hover:bg-ground pointer-events-auto flex size-11 items-center justify-center rounded-full transition-colors'
</script>

<template>
  <!-- Covers the poster of the card, whose link stays clickable underneath -->
  <div v-if="isReady" class="pointer-events-none absolute inset-x-0 top-0 aspect-2/3">
    <p
      v-if="badge"
      class="bg-ground/85 absolute top-2 left-2 flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[0.9375rem] font-bold"
    >
      <component :is="badge.icon" class="text-accent size-4 shrink-0" />
      <span v-if="badge.label" class="sr-only">{{ badge.label }}</span>
      {{ badge.text }}
    </p>
    <div
      v-if="!entry"
      class="absolute right-2 bottom-2 flex gap-1.5"
      :class="{ 'touch:right-1 touch:gap-0.5': !pinned }"
    >
      <div
        class="flex gap-1.5 transition-opacity"
        :class="
          !pinned && [
            'touch:gap-0.5 mouse:opacity-0 mouse:group-hover/card:opacity-100 mouse:focus-within:opacity-100',
            { 'touch:hidden': !open },
          ]
        "
      >
        <button
          type="button"
          :class="buttonClasses"
          :disabled="saving"
          :aria-label="`Marquer «&nbsp;${title}&nbsp;» comme vu`"
          title="Marquer comme vu"
          @click="markAsWatched"
        >
          <Eye class="size-5" />
        </button>
        <button
          v-if="!isStarted"
          type="button"
          :class="buttonClasses"
          :disabled="saving"
          :aria-pressed="isListed"
          :aria-label="`«&nbsp;${title}&nbsp;» dans la liste à voir`"
          :title="isListed ? 'Retirer de la liste à voir' : 'À voir plus tard'"
          @click="toggleWatchlist"
        >
          <component
            :is="isListed ? BookmarkCheck : BookmarkPlus"
            class="size-5"
            :class="{ 'text-accent': isListed }"
          />
        </button>
      </div>
      <button
        v-if="!pinned"
        type="button"
        :class="[buttonClasses, 'mouse:hidden']"
        :aria-expanded="open"
        :aria-label="`Ajouter «&nbsp;${title}&nbsp;»`"
        @click="open = !open"
      >
        <Plus class="size-5 transition-transform" :class="{ 'rotate-45': open }" />
      </button>
    </div>
  </div>
</template>
