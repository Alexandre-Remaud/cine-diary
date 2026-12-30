<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { AxiosError } from 'axios'
import { useUnsavedWarning } from '@/composables/useUnsavedWarning'
import { useAuthStore } from '@/stores/authStore'
import { useDiaryStore } from '@/stores/diaryStore'
import { useUiStore } from '@/stores/uiStore'
import { formatDate } from '@/utils/date'
import { getSeasonLabel, getTitle, isMovie } from '@/utils/media'
import type { DiaryTarget } from '@shared/types/diary.d.ts'
import type { TmdbMedia, TmdbTvSeason } from '@shared/types/tmdb.d.ts'
import BaseButton from '@/components/BaseButton.vue'
import { Eye, LogIn, RotateCcw } from '@lucide/vue'

const props = defineProps<{
  media: TmdbMedia
  season?: TmdbTvSeason
}>()

const authStore = useAuthStore()
const diaryStore = useDiaryStore()
const uiStore = useUiStore()

const target = computed<DiaryTarget>(() => ({
  mediaType: isMovie(props.media) ? 'movie' : 'tv',
  tmdbId: props.media.id,
  seasonNumber: props.season?.season_number ?? null,
}))
const entry = computed(() => diaryStore.findEntry(target.value))
const wasRewatched = computed(
  () => !!entry.value && entry.value.firstWatchedAt !== entry.value.lastWatchedAt,
)
const label = computed(() =>
  props.season ? `Journal, ${getSeasonLabel(props.season.season_number)}` : 'Journal',
)
const seen = computed(() => (props.season ? 'vue' : 'vu'))

const rating = ref<number | null>(null)
const comment = ref('')
const saving = ref(false)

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

const run = async (action: () => Promise<void>, successMessage: string) => {
  saving.value = true
  try {
    await action()
    uiStore.addToast('success', successMessage)
  } catch (e) {
    // The axios plugin already shows a toast when the server answered
    if (!(e as AxiosError).response) uiStore.addToast('error', 'Erreur lors de l’enregistrement')
  } finally {
    saving.value = false
  }
}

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

const rewatch = () => {
  if (!window.confirm('Remplacer la date du dernier visionnage par celle d’aujourd’hui ?')) return
  return run(() => diaryStore.rewatch(target.value), 'Dernier visionnage mis à jour')
}

const remove = () => {
  const name = props.season ? 'cette saison' : 'ce titre'
  if (!window.confirm(`Retirer ${name} du journal ? La note et le commentaire seront perdus.`)) {
    return
  }
  return run(() => diaryStore.remove(target.value), 'Retiré du journal')
}

const ratingClasses = (n: number) => [
  'title flex h-12 cursor-pointer items-center justify-center rounded-md text-2xl transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent',
  rating.value !== null && n <= rating.value ? 'bg-accent text-ground' : 'bg-raised hover:bg-line',
]
</script>

<template>
  <section class="mt-8 max-w-2xl" :aria-label="label">
    <BaseButton v-if="!authStore.isAuthenticated" to="/login" variant="ghost" :icon="LogIn">
      Se connecter pour l’ajouter au journal
    </BaseButton>
    <p v-else-if="diaryStore.loading" class="text-muted">Chargement...</p>
    <p v-else-if="diaryStore.error" class="text-danger">{{ diaryStore.error }}</p>
    <BaseButton
      v-else-if="!entry"
      size="lg"
      :icon="Eye"
      :loading="saving"
      @click="save('Ajouté au journal')"
    >
      Marquer comme {{ seen }}
    </BaseButton>
    <form
      v-else
      class="bg-surface flex flex-col gap-6 rounded-xl p-5 md:p-7"
      @submit.prevent="save('Journal mis à jour')"
    >
      <div>
        <p class="title flex items-center gap-2.5 text-3xl">
          <Eye class="text-accent size-6 shrink-0" />
          {{ wasRewatched ? `Re${seen}` : seen === 'vu' ? 'Vu' : 'Vue' }} le
          {{ formatDate(entry.lastWatchedAt) }}
        </p>
        <p v-if="wasRewatched" class="text-muted mt-2">
          Premier visionnage le {{ formatDate(entry.firstWatchedAt) }}
        </p>
      </div>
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
          class="bg-ground border-line hover:border-muted w-full rounded-lg border px-4 py-3 font-normal transition-colors"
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
  </section>
</template>
