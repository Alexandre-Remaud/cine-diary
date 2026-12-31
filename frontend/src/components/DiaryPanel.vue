<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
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
import { Eye, Pencil, RotateCcw, Star } from '@lucide/vue'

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

// Closed, the panel sums the entry up in a line or two
const open = ref(false)
const editingDates = ref(false)
const section = useTemplateRef('section')

// The button just used leaves the page: the focus goes on from the same place
const setOpen = async (value: boolean) => {
  open.value = value
  editingDates.value = false
  await nextTick()
  const next = value ? 'input[name=rating]:checked, input[name=rating]' : 'button'
  section.value?.querySelector<HTMLElement>(next)?.focus({ preventScroll: true })
}

watch(
  () => diaryStore.isToRate(target.value),
  (isToRate) => {
    if (!isToRate) return
    open.value = true
    diaryStore.toRate = null
  },
  { immediate: true },
)

const cancel = () => {
  rating.value = entry.value?.rating ?? null
  comment.value = entry.value?.comment ?? ''
  return setOpen(false)
}

// A radio already checked does not change when clicked again: here, that removes the rating
const clearRating = (n: number) => {
  if (rating.value === n) rating.value = null
}
// Browsers send no click for the space key on a checked radio
const toggleRating = (n: number) => {
  rating.value = rating.value === n ? null : n
}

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

const markAsWatched = async () => {
  if (await save('Ajouté au journal')) await setOpen(true)
}

const submit = async () => {
  // Dates still being changed stay on the screen, they have their own button
  if ((await save('Journal mis à jour')) && !editingDates.value) await setOpen(false)
}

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
  if (await run(() => diaryStore.remove(target.value), 'Retiré du journal')) await setOpen(false)
}

const ratingClasses = (n: number) => [
  'title flex h-11 cursor-pointer items-center justify-center rounded-md text-2xl transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent',
  rating.value !== null && n <= rating.value ? 'bg-accent text-ground' : 'bg-raised hover:bg-line',
]
</script>

<template>
  <section
    ref="section"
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
    <BaseButton v-else-if="!entry" size="lg" :icon="Eye" :loading="saving" @click="markAsWatched">
      Marquer comme {{ seen }}
    </BaseButton>
    <div v-else-if="!open" class="bg-surface max-w-2xl rounded-xl py-3 pr-3 pl-5">
      <div class="flex flex-wrap items-center gap-x-5 gap-y-1">
        <DiaryDates :dates="entry" :seen="seen" :saving="saving" :save="saveDates" readonly />
        <p v-if="entry.rating" class="flex items-center gap-1.5 font-bold">
          <Star class="fill-accent text-accent size-5" />{{ entry.rating }} / 10
        </p>
        <BaseButton
          variant="secondary"
          size="sm"
          class="ml-auto"
          :icon="Pencil"
          @click="setOpen(true)"
        >
          {{ entry.rating || entry.comment ? 'Modifier' : 'Noter' }}
        </BaseButton>
      </div>
      <p v-if="entry.comment" class="mt-1 mb-1 line-clamp-3 pr-2 whitespace-pre-line">
        {{ entry.comment }}
      </p>
    </div>
    <div v-else class="bg-surface flex max-w-2xl flex-col gap-4 rounded-xl p-5">
      <DiaryDates
        v-model:editing="editingDates"
        :dates="entry"
        :seen="seen"
        :saving="saving"
        :save="saveDates"
      />
      <form class="flex flex-col gap-4" @submit.prevent="submit">
        <fieldset>
          <legend class="font-semibold">Note (optionnelle)</legend>
          <div class="mt-2 grid grid-cols-5 gap-1.5 sm:grid-cols-10">
            <label
              v-for="n in 10"
              :key="n"
              :class="ratingClasses(n)"
              :title="n === rating ? 'Enlever la note' : undefined"
            >
              <input
                v-model="rating"
                type="radio"
                name="rating"
                :value="n"
                class="sr-only"
                @click="clearRating(n)"
                @keydown.space.prevent="toggleRating(n)"
              />
              {{ n }}
            </label>
          </div>
        </fieldset>
        <label class="flex flex-col gap-2 font-semibold">
          Commentaire (optionnel)
          <textarea
            v-model="comment"
            rows="2"
            maxlength="2000"
            class="field bg-ground field-sizing-content max-h-80 min-h-19 w-full rounded-lg px-4 py-2.5 font-normal"
          ></textarea>
        </label>
        <div class="flex flex-wrap items-center gap-2">
          <BaseButton type="submit" size="sm" :loading="saving">Enregistrer</BaseButton>
          <BaseButton
            variant="secondary"
            size="sm"
            :icon="RotateCcw"
            :disabled="saving"
            @click="rewatch"
          >
            Je l’ai re{{ seen }}
          </BaseButton>
          <BaseButton variant="text" size="sm" :disabled="saving" @click="cancel">
            Annuler
          </BaseButton>
          <BaseButton
            variant="text"
            size="sm"
            class="sm:ml-auto"
            :disabled="saving"
            @click="remove"
          >
            Retirer du journal
          </BaseButton>
        </div>
      </form>
    </div>
  </section>
</template>
