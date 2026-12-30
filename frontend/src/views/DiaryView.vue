<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import type { DiaryEntry } from '@shared/types/diary.d.ts'
import MediaPoster from '@/components/MediaPoster.vue'
import { useDiaryStore } from '@/stores/diaryStore'
import { formatDate, formatMonth } from '@/utils/date'
import { getSeasonLabel } from '@/utils/media'
import { Star } from '@lucide/vue'

const diaryStore = useDiaryStore()
const { entries, loading, error } = storeToRefs(diaryStore)

const months = computed(() => {
  const groups = new Map<string, DiaryEntry[]>()
  for (const entry of entries.value) {
    const month = entry.lastWatchedAt ? formatMonth(entry.lastWatchedAt) : 'Date inconnue'
    groups.set(month, [...(groups.get(month) ?? []), entry])
  }
  return groups
})

const getKind = ({ mediaType, seasonNumber }: DiaryEntry) => {
  if (mediaType === 'movie') return 'Film'
  return seasonNumber === null ? 'Série' : getSeasonLabel(seasonNumber)
}

onMounted(() => diaryStore.load())
</script>

<template>
  <div class="gutter flex flex-1 flex-col pt-10 pb-8 md:pt-14">
    <h1 class="title text-7xl md:text-9xl">Mon journal</h1>

    <p v-if="loading && !entries.length" class="text-muted mt-8 animate-pulse">Chargement...</p>
    <p v-else-if="error" class="text-danger mt-8">{{ error }}</p>
    <p v-else-if="!entries.length" class="text-muted mt-8 max-w-prose text-lg">
      Rien pour l’instant. Ouvrez la fiche d’un film ou d’une série et marquez-le comme vu.
    </p>
    <section v-for="[month, monthEntries] in months" v-else :key="month" class="mt-10">
      <h2 class="title text-muted text-3xl first-letter:uppercase">{{ month }}</h2>
      <ul class="mt-5 grid gap-x-10 gap-y-8 lg:grid-cols-2">
        <li
          v-for="entry in monthEntries"
          :key="`${entry.mediaType}-${entry.tmdbId}-${entry.seasonNumber}`"
        >
          <RouterLink
            :to="{ name: 'MediaDetail', params: { type: entry.mediaType, id: entry.tmdbId } }"
            class="group flex gap-5 rounded-md"
          >
            <MediaPoster
              :path="entry.posterPath"
              :title="entry.title"
              class="group-hover:ring-ink w-28 shrink-0 self-start ring-2 ring-transparent transition-shadow md:w-40"
            />
            <div class="min-w-0 flex-1">
              <h3 class="title text-4xl md:text-5xl">{{ entry.title }}</h3>
              <p class="mt-2 font-semibold">{{ getKind(entry) }}</p>
              <p v-if="entry.lastWatchedAt" class="text-muted">
                <template v-if="entry.firstWatchedAt === entry.lastWatchedAt">
                  Visionnage le {{ formatDate(entry.lastWatchedAt) }}
                </template>
                <template v-else>
                  Dernier visionnage le {{ formatDate(entry.lastWatchedAt) }}<br />
                  <template v-if="entry.firstWatchedAt">
                    Premier visionnage le {{ formatDate(entry.firstWatchedAt) }}
                  </template>
                  <template v-else>Date du premier visionnage inconnue</template>
                </template>
              </p>
              <p v-if="entry.rating" class="mt-2 flex items-center gap-1.5 text-lg font-bold">
                <Star class="fill-accent text-accent size-5" />{{ entry.rating }} / 10
              </p>
              <p v-if="entry.comment" class="mt-3 break-words whitespace-pre-line">
                {{ entry.comment }}
              </p>
            </div>
          </RouterLink>
        </li>
      </ul>
    </section>
  </div>
</template>
