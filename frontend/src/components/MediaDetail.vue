<script setup lang="ts">
import type { TmdbMediaDetail } from '@shared/types/tmdb.d.ts'
import BaseButton from '@/components/BaseButton.vue'
import MediaBackdrop from '@/components/MediaBackdrop.vue'
import MediaPoster from '@/components/MediaPoster.vue'
import RetryError from '@/components/RetryError.vue'
import { formatDuration } from '@/utils/date'
import { getGenreName } from '@/utils/genres'
import { getTitle, getVote, getYear, isMovie } from '@/utils/media'
import { Play, Star } from '@lucide/vue'

defineProps<{
  media: TmdbMediaDetail | null
  loading: boolean
  error: string | null
}>()

const emit = defineEmits<{
  (e: 'retry'): void
}>()
</script>

<template>
  <p v-if="loading" class="text-muted m-auto animate-pulse py-32">Chargement...</p>
  <article v-else-if="media" class="gutter relative isolate -mt-14 pt-28 pb-12 md:-mt-16 md:pt-31">
    <div class="absolute inset-x-0 top-0 -z-10 h-[42svh] md:h-[64svh]">
      <MediaBackdrop :media="media" />
    </div>
    <div class="grid gap-x-12 gap-y-6 md:grid-cols-[16rem_minmax(0,1fr)] lg:grid-cols-[21rem_1fr]">
      <MediaPoster
        :path="media.poster_path"
        :title="getTitle(media)"
        :alt="`Affiche de ${getTitle(media)}`"
        size="w500"
        class="w-36 self-start shadow-2xl shadow-black/60 md:w-full"
      />
      <div class="min-w-0">
        <h1 class="title text-6xl lg:text-8xl">{{ getTitle(media) }}</h1>
        <div class="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 font-semibold">
          <span v-if="getYear(media) !== '—'">{{ getYear(media) }}</span>
          <span v-if="getVote(media)" class="flex items-center gap-1.5">
            <Star class="fill-accent text-accent size-4" />{{ getVote(media) }} / 10
          </span>
          <template v-if="isMovie(media)">
            <span v-if="media.runtime">{{ formatDuration(media.runtime) }}</span>
          </template>
          <template v-else>
            <span>Saisons&nbsp;: {{ media.number_of_seasons }}</span>
            <span>Épisodes&nbsp;: {{ media.number_of_episodes }}</span>
          </template>
          <span v-if="media.trailerUrl" class="flex items-center gap-4">
            <!-- Left out on phones, where the button often goes to the next line -->
            <span class="bg-muted/50 h-5 w-px max-sm:hidden"></span>
            <BaseButton :href="media.trailerUrl" variant="secondary" size="xs" :icon="Play">
              Bande-annonce
            </BaseButton>
          </span>
        </div>
        <ul v-if="media.genres?.length" class="mt-4 flex flex-wrap gap-2">
          <li v-for="genre in media.genres" :key="genre.id">
            <RouterLink
              :to="{ name: isMovie(media) ? 'Movies' : 'TvShow', query: { genre: genre.id } }"
              class="bg-raised hover:bg-line inline-block rounded-full px-3 py-1 text-[0.9375rem] transition-colors"
            >
              {{ getGenreName(genre.name) }}
            </RouterLink>
          </li>
        </ul>
        <slot name="watch" />
        <p v-if="media.tagline" class="mt-6 text-xl font-semibold">{{ media.tagline }}</p>
        <p
          v-if="media.overview"
          class="max-w-[65ch] text-lg"
          :class="media.tagline ? 'mt-4' : 'mt-6'"
        >
          {{ media.overview }}
        </p>
        <p v-else class="text-muted mt-4 text-lg">Pas de résumé en français.</p>
        <slot />
      </div>
    </div>
  </article>
  <RetryError
    v-else-if="error"
    :message="error"
    class="gutter m-auto justify-center py-32 text-center"
    @retry="emit('retry')"
  />
</template>
