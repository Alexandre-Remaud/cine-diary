<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import type { DiaryEntry } from '@shared/types/diary.d.ts'
import BaseRail from '@/components/BaseRail.vue'
import EntryCard from '@/components/EntryCard.vue'
import MediaHero from '@/components/MediaHero.vue'
import PosterActions from '@/components/PosterActions.vue'
import ProgressCard from '@/components/ProgressCard.vue'
import ResumeHero from '@/components/ResumeHero.vue'
import SuggestionRail from '@/components/SuggestionRail.vue'
import Rail from '@/components/TmdbRail.vue'
import WelcomeHero from '@/components/WelcomeHero.vue'
import { useAuthStore } from '@/stores/authStore'
import { useDiaryStore } from '@/stores/diaryStore'
import { useProgressStore } from '@/stores/progressStore'
import { useTmdbStore } from '@/stores/tmdbStore'
import { useWatchlistStore } from '@/stores/watchlistStore'
import { formatDate } from '@/utils/date'
import { getEntryKind } from '@/utils/media'
import { Bookmark, BookOpen, Tv } from '@lucide/vue'

const RAIL_SIZE = 20

const authStore = useAuthStore()
const diaryStore = useDiaryStore()
const progressStore = useProgressStore()
const tmdbStore = useTmdbStore()
const watchlistStore = useWatchlistStore()
const { homeRails, loading, error } = storeToRefs(tmdbStore)

// Otherwise the trending movie would show up first, then be replaced
const isWaiting = computed(() => !progressStore.loaded && !progressStore.error)

const shows = computed(() => {
  const current = progressStore.entries.filter(
    ({ status }) => status !== 'finished' && status !== 'abandoned',
  )
  return [
    ...current.filter(({ status }) => status === 'available'),
    ...current.filter(({ status }) => status !== 'available'),
  ]
})
const resumable = computed(() => shows.value.filter(({ status }) => status === 'available'))
const watchlist = computed(() => watchlistStore.toWatch.slice(0, RAIL_SIZE))
const lastViewings = computed(() =>
  diaryStore.entries.filter(({ lastWatchedAt }) => lastWatchedAt).slice(0, RAIL_SIZE),
)

const featured = computed(() => tmdbStore.rails.trendingMovies[0])

const getEntryKey = (entry: { mediaType: string; tmdbId: number; seasonNumber?: number | null }) =>
  `${entry.mediaType}-${entry.tmdbId}-${entry.seasonNumber}`
const getViewing = (entry: DiaryEntry) =>
  `${getEntryKind(entry)}, ${formatDate(entry.lastWatchedAt!)}`

onMounted(() => {
  if (!authStore.isAuthenticated) return
  progressStore.load()
  tmdbStore.loadHomeRails()
})
</script>

<template>
  <WelcomeHero v-if="!authStore.isAuthenticated" />
  <template v-else>
    <div v-if="isWaiting" class="min-h-[72svh] md:min-h-[78svh]" aria-busy="true"></div>
    <ResumeHero v-else-if="resumable.length" :entries="resumable" />
    <MediaHero v-else-if="featured" :media="featured" />
    <div class="flex flex-col gap-10 py-8 md:gap-14">
      <BaseRail
        v-if="shows.length"
        v-slot="{ item }"
        title="Séries en cours"
        :items="shows"
        :item-key="(show) => String(show.tmdbId)"
        :icon="Tv"
      >
        <ProgressCard :entry="item" />
      </BaseRail>
      <BaseRail
        v-if="watchlist.length"
        v-slot="{ item }"
        title="À voir"
        :items="watchlist"
        :item-key="getEntryKey"
        :icon="Bookmark"
      >
        <EntryCard :entry="item" :subtitle="item.mediaType === 'movie' ? 'Film' : 'Série'">
          <PosterActions v-bind="item" pinned />
        </EntryCard>
      </BaseRail>
      <BaseRail
        v-if="lastViewings.length"
        v-slot="{ item }"
        title="Derniers visionnages"
        :items="lastViewings"
        :item-key="getEntryKey"
        :icon="BookOpen"
      >
        <EntryCard :entry="item" :season="item.seasonNumber" :subtitle="getViewing(item)" />
      </BaseRail>
      <SuggestionRail />
      <Rail
        v-for="rail in homeRails"
        :key="rail.title"
        :title="rail.title"
        :items="rail.items"
        :loading="loading"
        :error="error"
        :retry="tmdbStore.loadHomeRails"
        :icon="rail.icon"
      />
    </div>
  </template>
</template>
