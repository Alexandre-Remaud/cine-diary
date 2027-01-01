<script setup lang="ts">
import { computed } from 'vue'
import type { Recap } from '@shared/types/recap.d.ts'
import BarChart from '@/components/BarChart.vue'
import FigureList from '@/components/FigureList.vue'
import MediaPoster from '@/components/MediaPoster.vue'
import { formatAverage, toMonthBars } from '@/utils/diaryStats'
import { getGenreName } from '@/utils/genres'
import { getEntryKind } from '@/utils/media'
import { Star } from '@lucide/vue'

// Also shown to guests: nothing here leads to a page that asks them to log in
const props = defineProps<{
  recap: Recap
}>()

const hours = computed(() => Math.round(props.recap.minutes / 60))
const figures = computed(() => {
  const { movies, shows, rewatched, averageRating } = props.recap
  return [
    { label: movies > 1 ? 'Films' : 'Film', value: movies },
    { label: shows > 1 ? 'Séries' : 'Série', value: shows },
    {
      label: hours.value > 1 ? 'Heures' : 'Heure',
      value: props.recap.minutes ? hours.value.toLocaleString('fr-FR') : '—',
    },
    { label: rewatched > 1 ? 'Titres revus' : 'Titre revu', value: rewatched },
    { label: 'Note moyenne', value: formatAverage(averageRating) },
  ]
})

const missing = computed(() => {
  const count = props.recap.unknownLengths
  if (!count) return ''
  return count > 1
    ? `, sans ${count} titres de durée inconnue`
    : ', sans un titre de durée inconnue'
})

const months = computed(() => toMonthBars(props.recap.months, props.recap.year))
const viewingCount = computed(() => props.recap.months.reduce((sum, count) => sum + count, 0))

const maxGenre = computed(() => Math.max(1, ...props.recap.genres.map(({ count }) => count)))

const best = computed(() =>
  [
    { title: 'Films préférés', items: props.recap.bestMovies },
    { title: 'Séries préférées', items: props.recap.bestShows },
  ].filter(({ items }) => items.length),
)
</script>

<template>
  <div>
    <FigureList :figures="figures" />
    <p v-if="recap.minutes" class="text-muted mt-6">
      Durée estimée avec TMDB{{ missing }}. Une saison compte dès qu’elle est dans le journal, pas
      avant.
    </p>

    <section v-for="{ title, items } in best" :key="title" class="mt-12">
      <h2 class="title text-4xl">{{ title }}</h2>
      <ol class="mt-5 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-5 lg:gap-x-5">
        <li v-for="item in items" :key="item.tmdbId" class="min-w-0">
          <MediaPoster :path="item.posterPath" :title="item.title" />
          <p class="mt-3 truncate leading-snug font-semibold" :title="item.title">
            {{ item.title }}
          </p>
          <p class="text-muted flex flex-wrap items-center gap-x-2 text-[0.9375rem]">
            <span class="text-ink flex items-center gap-1 font-bold">
              <Star class="fill-accent text-accent size-3.5" aria-hidden="true" />{{ item.rating }}
              / 10
            </span>
            <span v-if="item.seasonNumber !== null">{{ getEntryKind(item) }}</span>
          </p>
        </li>
      </ol>
    </section>

    <div class="mt-12 grid gap-6 lg:grid-cols-2">
      <section class="bg-surface rounded-xl p-5 md:p-7">
        <h2 class="title text-3xl">Visionnages par mois</h2>
        <p class="text-muted mt-2 mb-6">{{ viewingCount }} en {{ recap.year }}</p>
        <BarChart :bars="months" />
      </section>
      <section v-if="recap.genres.length" class="bg-surface rounded-xl p-5 md:p-7">
        <h2 class="title text-3xl">Genres les plus vus</h2>
        <p class="text-muted mt-2 mb-6">Nombre de titres, un titre peut avoir plusieurs genres</p>
        <ol class="flex flex-col gap-3">
          <li v-for="{ name, count } in recap.genres" :key="name">
            <p class="flex justify-between gap-4">
              <span>{{ getGenreName(name) }}</span>
              <span class="font-semibold">{{ count }}</span>
            </p>
            <div class="bg-raised mt-1 h-2 rounded-full" aria-hidden="true">
              <div
                class="bg-accent h-full rounded-full"
                :style="{ width: `${(count / maxGenre) * 100}%` }"
              ></div>
            </div>
          </li>
        </ol>
      </section>
    </div>
  </div>
</template>
