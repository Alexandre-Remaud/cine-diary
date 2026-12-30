<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import type { ProgressEntry } from '@shared/types/progress.d.ts'
import type { TmdbEpisode, TmdbTvSeason, TmdbTvShow } from '@shared/types/tmdb.d.ts'
import DiaryPanel from '@/components/DiaryPanel.vue'
import MediaPoster from '@/components/MediaPoster.vue'
import RetryError from '@/components/RetryError.vue'
import { useSaving } from '@/composables/useSaving'
import { useSeasonEnd } from '@/composables/useSeasonEnd'
import { useAuthStore } from '@/stores/authStore'
import { useConfirmStore } from '@/stores/confirmStore'
import { useDiaryStore } from '@/stores/diaryStore'
import { useProgressStore } from '@/stores/progressStore'
import { useTmdbStore } from '@/stores/tmdbStore'
import { formatAirDate, formatDuration, toDay } from '@/utils/date'
import { getSeasonLabel, getTitle, imageUrl } from '@/utils/media'
import { Check, ChevronDown, Eye, Star } from '@lucide/vue'

const props = defineProps<{
  show: TmdbTvShow
  season: TmdbTvSeason
  // The season that the address of the page points to
  linked?: boolean
}>()

const authStore = useAuthStore()
const confirmStore = useConfirmStore()
const diaryStore = useDiaryStore()
const progressStore = useProgressStore()
const tmdbStore = useTmdbStore()

const { saving, run } = useSaving()
const { offerDiary } = useSeasonEnd()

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

const loadEpisodes = async () => {
  if (episodes.value || loading.value) return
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

const toggle = () => {
  open.value = !open.value
  opened.value = true
  if (open.value) return loadEpisodes()
}

// Reached from a link to this season, such as from the diary
const element = ref<HTMLElement | null>(null)
onMounted(() => {
  if (!props.linked) return
  toggle()
  // Coming back to the page restores its own scroll instead. After the one of the router.
  if (window.history.state?.scroll) return
  requestAnimationFrame(() => element.value?.scrollIntoView?.())
})

const today = toDay(new Date().toISOString())
const progress = computed(() => progressStore.findEntry(props.show.id))
// The special episodes come in no particular order, so none can be the last one watched
const isTracked = computed(
  () => authStore.isAuthenticated && progressStore.loaded && props.season.season_number > 0,
)

// Without any progress, a season in the diary was watched whole, as was every season of a show in it
const diaryEntry = computed(
  () =>
    entry.value ??
    diaryStore.findEntry({ mediaType: 'tv', tmdbId: props.show.id, seasonNumber: null }),
)
// What came out since the viewing remains to be watched
const isInDiary = (airDate: string | null) => {
  if (!diaryEntry.value || !airDate || airDate > today) return false
  const { lastWatchedAt } = diaryEntry.value
  return !lastWatchedAt || airDate <= toDay(lastWatchedAt)
}

const isWatched = ({ episode_number: number, air_date }: TmdbEpisode) => {
  if (!isTracked.value) return false
  if (!progress.value) return isInDiary(air_date)
  const { seasonNumber, episodeNumber } = progress.value
  if (props.season.season_number !== seasonNumber) return props.season.season_number < seasonNumber
  return episodeNumber === null || number <= episodeNumber
}

const progressLabel = computed(() => {
  if (!isTracked.value || !progress.value) return null
  const { seasonNumber, episodeNumber } = progress.value
  if (props.season.season_number > seasonNumber) return null
  if (props.season.season_number < seasonNumber || episodeNumber === null) return 'Tous vus'
  return episodeNumber ? `Vus jusqu’au ${episodeNumber}` : null
})

const isOut = ({ air_date }: TmdbEpisode) => !!air_date && air_date <= today

const saveProgress = (seasonNumber: number, episodeNumber: number | null) =>
  progressStore.save({
    tmdbId: props.show.id,
    title: getTitle(props.show),
    posterPath: props.show.poster_path,
    seasonNumber,
    episodeNumber,
  })

// Goes back to the episode before the one given, in the previous season if needed
const unwatch = async (index: number) => {
  const previous = episodes.value?.[index - 1]
  if (previous) return saveProgress(props.season.season_number, previous.episode_number)
  const previousSeasons = (props.show.seasons ?? [])
    .map((season) => season.season_number)
    .filter((number) => number > 0 && number < props.season.season_number)
  if (previousSeasons.length) return saveProgress(Math.max(...previousSeasons), null)
  // A show in the diary starts again from its first episode, instead of being seen as watched
  if (diaryEntry.value) return saveProgress(props.season.season_number, 0)
  return progressStore.remove(props.show.id)
}

const toggleEpisode = async (episode: TmdbEpisode, index: number) => {
  const { episode_number: number } = episode
  if (!isWatched(episode)) {
    let saved: ProgressEntry | undefined
    await run(
      async () => void (saved = await saveProgress(props.season.season_number, number)),
      `Vu jusqu’à l’épisode ${number}`,
    )
    return saved && offerDiary(saved, props.season.poster_path)
  }
  const isFurther = !progress.value || progress.value.seasonNumber > props.season.season_number
  if (isFurther) {
    const confirmed = await confirmStore.ask({
      title: 'Revenir en arrière\u00a0?',
      message: `La série reprendra à l’épisode ${number} (${label.value})\u00a0: cet épisode et tous les suivants repasseront à voir.`,
      confirmLabel: 'Reprendre ici',
    })
    if (!confirmed) return
  }
  return run(async () => void (await unwatch(index)), `Épisode ${number} à voir`)
}
</script>

<template>
  <li ref="element" class="scroll-mt-16">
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
            <span>Épisodes&nbsp;: {{ season.episode_count }}</span>
            <span v-if="progressLabel" class="text-ink">{{ progressLabel }}</span>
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
      <RetryError
        v-else-if="failed"
        message="Les épisodes n’ont pas pu être chargés."
        class="mt-8"
        @retry="loadEpisodes"
      />
      <p v-else-if="!episodes?.length" class="text-muted mt-8">Aucun épisode annoncé.</p>
      <ol v-else class="mt-8 grid gap-x-10 gap-y-7 lg:grid-cols-2">
        <li
          v-for="(episode, index) in episodes"
          :key="episode.id"
          class="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-4 md:gap-x-5"
        >
          <div
            class="bg-raised aspect-video w-28 self-start overflow-hidden rounded-md sm:row-span-2 sm:w-44"
          >
            <img
              v-if="episode.still_path"
              :src="imageUrl(episode.still_path, 'w300')"
              alt=""
              class="size-full object-cover"
              loading="lazy"
            />
          </div>
          <div>
            <h4 class="leading-snug font-semibold">
              {{ episode.episode_number }}. {{ episode.name }}
            </h4>
            <p class="text-muted flex flex-wrap gap-x-4 text-[0.9375rem]">
              <span v-if="episode.air_date">{{ formatAirDate(episode.air_date) }}</span>
              <span v-if="episode.runtime">{{ formatDuration(episode.runtime) }}</span>
            </p>
          </div>
          <button
            v-if="isTracked && isOut(episode)"
            type="button"
            class="col-start-3 row-start-1 flex size-11 items-center justify-center rounded-full transition-colors"
            :class="
              isWatched(episode) ? 'bg-accent text-ground' : 'bg-raised text-muted hover:text-ink'
            "
            :disabled="saving"
            :aria-pressed="isWatched(episode)"
            :aria-label="`Épisode ${episode.episode_number} vu`"
            :title="isWatched(episode) ? 'Pas encore vu' : 'Vu jusqu’ici'"
            @click="toggleEpisode(episode, index)"
          >
            <Check class="size-5" />
          </button>
          <!-- Under the picture on phones, where the column of the title is too narrow for it -->
          <p
            v-if="episode.overview"
            class="col-span-3 mt-2 text-[0.9375rem] sm:col-span-1 sm:col-start-2"
          >
            {{ episode.overview }}
          </p>
        </li>
      </ol>
    </div>
  </li>
</template>
