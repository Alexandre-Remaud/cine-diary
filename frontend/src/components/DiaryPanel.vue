<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useSaving } from '@/composables/useSaving'
import { useUnsavedWarning } from '@/composables/useUnsavedWarning'
import { useAuthStore } from '@/stores/authStore'
import { useConfirmStore } from '@/stores/confirmStore'
import { useDiaryStore } from '@/stores/diaryStore'
import { getDiaryPanelId, getSeasonLabel, getTitle, isMovie } from '@/utils/media'
import type { DiaryDates as Dates, DiaryTarget } from '@shared/types/diary.d.ts'
import type { TmdbMedia, TmdbTvSeason } from '@shared/types/tmdb.d.ts'
import BaseButton from '@/components/BaseButton.vue'
import DiaryDates from '@/components/DiaryDates.vue'
import RetryError from '@/components/RetryError.vue'
import { Eye, RotateCcw } from '@lucide/vue'

const props = defineProps<{
  media: TmdbMedia
  season?: TmdbTvSeason
}>()

const authStore = useAuthStore()
const confirmStore = useConfirmStore()
const diaryStore = useDiaryStore()

const target = computed<DiaryTarget>(() => ({
  mediaType: isMovie(props.media) ? 'movie' : 'tv',
  tmdbId: props.media.id,
  seasonNumber: props.season?.season_number ?? null,
}))
const entry = computed(() => diaryStore.findEntry(target.value))
const label = computed(() =>
  props.season ? `Journal, ${getSeasonLabel(props.season.season_number)}` : 'Journal',
)
const seen = computed<'vu' | 'vue'>(() => (props.season ? 'vue' : 'vu'))

const rating = ref<number | null>(null)
const comment = ref('')
const { saving, run } = useSaving()

// Not the entry itself: a rewatch replaces it, which would drop the unsaved changes of the form
watch(
  [() => entry.value?.rating, () => entry.value?.comment],
  ([savedRating, savedComment]) => {
    rating.value = savedRating ?? null
    comment.value = savedComment ?? ''
  },
  { immediate: true },
)

useUnsavedWarning(
  () =>
    authStore.isAuthenticated &&
    !!entry.value &&
    (rating.value !== entry.value.rating ||
      comment.value.trim() !== (entry.value.comment ?? '').trim()),
)

const save = (successMessage: string) =>
  run(
    () =>
      diaryStore.save({
        ...target.value,
        title: getTitle(props.media),
        posterPath: props.season?.poster_path ?? props.media.poster_path,
        rating: rating.value,
        comment: comment.value,
      }),
    successMessage,
  )

const saveDates = (dates: Dates) =>
  run(() => diaryStore.setDates(target.value, dates), 'Date mise à jour')

const rewatch = async () => {
  const confirmed = await confirmStore.ask({
    title: 'Nouveau visionnage\u00a0?',
    message: 'La date du dernier visionnage sera remplacée par celle d’aujourd’hui.',
    confirmLabel: 'Remplacer la date',
  })
  if (!confirmed) return
  return run(() => diaryStore.rewatch(target.value), 'Dernier visionnage mis à jour')
}

const remove = async () => {
  const season = props.season ? ` (${getSeasonLabel(props.season.season_number)})` : ''
  const confirmed = await confirmStore.ask({
    title: 'Retirer du journal\u00a0?',
    message: `Vous allez retirer «\u00a0${getTitle(props.media)}\u00a0»${season} du journal. La note, le commentaire et les dates de visionnage seront effacés.`,
    confirmLabel: 'Retirer du journal',
    danger: true,
  })
  if (!confirmed) return
  return run(() => diaryStore.remove(target.value), 'Retiré du journal')
}

const ratingClasses = (n: number) => [
  'title flex h-12 cursor-pointer items-center justify-center rounded-md text-2xl transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent',
  rating.value !== null && n <= rating.value ? 'bg-accent text-ground' : 'bg-raised hover:bg-line',
]
</script>

<template>
  <section
    :id="getDiaryPanelId(season?.season_number)"
    class="mt-8 scroll-mt-24"
    :class="{ 'w-full': entry }"
    :aria-label="label"
  >
    <RetryError
      v-if="diaryStore.error && !diaryStore.loaded"
      :message="diaryStore.error"
      @retry="diaryStore.load()"
    />
    <p v-else-if="diaryStore.loading && !diaryStore.loaded" class="text-muted">Chargement...</p>
    <BaseButton
      v-else-if="!entry"
      size="lg"
      :icon="Eye"
      :loading="saving"
      @click="save('Ajouté au journal')"
    >
      Marquer comme {{ seen }}
    </BaseButton>
    <div v-else class="bg-surface max-w-2xl flex flex-col gap-6 rounded-xl p-5 md:p-7">
      <DiaryDates :dates="entry" :seen="seen" :saving="saving" :save="saveDates" />
      <form class="flex flex-col gap-6" @submit.prevent="save('Journal mis à jour')">
        <fieldset>
          <legend class="font-semibold">Note (optionnelle)</legend>
          <div class="mt-2 grid grid-cols-5 gap-1.5 sm:grid-cols-10">
            <label v-for="n in 10" :key="n" :class="ratingClasses(n)">
              <input v-model="rating" type="radio" name="rating" :value="n" class="sr-only" />
              {{ n }}
            </label>
          </div>
          <label
            class="has-checked:text-ink text-muted has-focus-visible:outline-accent mt-2 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded has-focus-visible:outline-2"
          >
            <input
              v-model="rating"
              type="radio"
              name="rating"
              :value="null"
              class="accent-accent size-4"
            />
            Pas de note
          </label>
        </fieldset>
        <label class="flex flex-col gap-2 font-semibold">
          Commentaire (optionnel)
          <textarea
            v-model="comment"
            rows="4"
            maxlength="2000"
            class="field bg-ground w-full rounded-lg px-4 py-3 font-normal"
          ></textarea>
        </label>
        <div class="flex flex-wrap gap-2">
          <BaseButton type="submit" :loading="saving">Enregistrer</BaseButton>
          <BaseButton variant="secondary" :icon="RotateCcw" :disabled="saving" @click="rewatch">
            Je l’ai re{{ seen }}
          </BaseButton>
          <BaseButton variant="text" :disabled="saving" @click="remove"
            >Retirer du journal</BaseButton
          >
        </div>
      </form>
    </div>
  </section>
</template>
