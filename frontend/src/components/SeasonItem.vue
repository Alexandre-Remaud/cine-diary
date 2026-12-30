<script setup lang="ts">
import { computed, ref } from 'vue'
import type { TmdbEpisode, TmdbTvSeason, TmdbTvShow } from '@shared/types/tmdb.d.ts'
import DiaryPanel from '@/components/DiaryPanel.vue'
import MediaPoster from '@/components/MediaPoster.vue'
import { useDiaryStore } from '@/stores/diaryStore'
import { useTmdbStore } from '@/stores/tmdbStore'
import { formatDate } from '@/utils/date'
import { getSeasonLabel, imageUrl } from '@/utils/media'
import { ChevronDown, Eye, Star } from '@lucide/vue'

const props = defineProps<{
  show: TmdbTvShow
  season: TmdbTvSeason
}>()

const diaryStore = useDiaryStore()
const tmdbStore = useTmdbStore()

const open = ref(false)
// Kept once opened: closing a season must not drop its unsaved rating and comment
const opened = ref(false)
const loading = ref(false)
const failed = ref(false)
const episodes = ref<TmdbEpisode[] | null>(null)

const label = computed(() => getSeasonLabel(props.season.season_number))
const entry = computed(() =>
  diaryStore.findEntry({
    mediaType: 'tv',
    tmdbId: props.show.id,
    seasonNumber: props.season.season_number,
  }),
)
const panelId = computed(() => `season-${props.season.season_number}`)

const toggle = async () => {
  open.value = !open.value
  opened.value = true
  if (!open.value || episodes.value || loading.value) return
  loading.value = true
  failed.value = false
  try {
    episodes.value = await tmdbStore.fetchEpisodes(props.show.id, props.season.season_number)
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}

// Without a time, the date would be read as UTC and could show the day before
const formatAirDate = (date: string) => formatDate(`${date}T00:00`)
</script>

<template>
  <li>
    <h3>
      <button
        type="button"
        class="group flex w-full items-center gap-4 py-4 text-left md:gap-6"
        :aria-expanded="open"
        :aria-controls="panelId"
        @click="toggle"
      >
        <MediaPoster
          :path="season.poster_path"
          title=""
          size="w154"
          class="w-14 shrink-0 md:w-18"
        />
        <span class="min-w-0 flex-1">
          <span class="title block text-3xl md:text-4xl">{{ label }}</span>
          <span class="text-muted mt-1 flex flex-wrap gap-x-4">
            <span v-if="season.name && season.name !== label">{{ season.name }}</span>
            <span>Épisodes : {{ season.episode_count }}</span>
            <span v-if="season.air_date">{{ season.air_date.split('-')[0] }}</span>
          </span>
        </span>
        <span v-if="entry" class="flex shrink-0 items-center gap-1.5 font-bold">
          <template v-if="entry.rating">
            <Star class="fill-accent text-accent size-5" />{{ entry.rating }} / 10
          </template>
          <template v-else><Eye class="text-accent size-5" />Vue</template>
        </span>
        <ChevronDown
          class="text-muted group-hover:text-ink size-6 shrink-0 transition"
          :class="{ 'rotate-180': open }"
        />
      </button>
    </h3>
    <div v-if="opened" v-show="open" :id="panelId" class="pb-10">
      <p v-if="season.overview" class="max-w-[65ch]">{{ season.overview }}</p>
      <DiaryPanel :media="show" :season="season" />
      <p v-if="loading" class="text-muted mt-8 animate-pulse">Chargement des épisodes...</p>
      <p v-else-if="failed" class="text-danger mt-8">
        Les épisodes n’ont pas pu être chargés. Refermez puis rouvrez la saison pour réessayer.
      </p>
      <p v-else-if="!episodes?.length" class="text-muted mt-8">Aucun épisode annoncé.</p>
      <ol v-else class="mt-8 grid gap-x-10 gap-y-7 lg:grid-cols-2">
        <li v-for="episode in episodes" :key="episode.id" class="flex gap-4 md:gap-5">
          <div
            class="bg-raised aspect-video w-28 shrink-0 self-start overflow-hidden rounded-md sm:w-44"
          >
            <img
              v-if="episode.still_path"
              :src="imageUrl(episode.still_path, 'w300')"
              alt=""
              class="size-full object-cover"
              loading="lazy"
            />
          </div>
          <div class="min-w-0 flex-1">
            <h4 class="leading-snug font-semibold">
              {{ episode.episode_number }}. {{ episode.name }}
            </h4>
            <p class="text-muted flex flex-wrap gap-x-4 text-[0.9375rem]">
              <span v-if="episode.air_date">{{ formatAirDate(episode.air_date) }}</span>
              <span v-if="episode.runtime">{{ episode.runtime }} min</span>
            </p>
            <p v-if="episode.overview" class="mt-2 text-[0.9375rem]">{{ episode.overview }}</p>
          </div>
        </li>
      </ol>
    </div>
  </li>
</template>
