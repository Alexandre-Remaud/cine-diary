<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { AxiosError } from 'axios'
import { useAuthStore } from '@/stores/authStore'
import { useDiaryStore } from '@/stores/diaryStore'
import { useUiStore } from '@/stores/uiStore'
import { formatDate } from '@/utils/date'
import type { TmdbMedia } from '@shared/types/tmdb.d.ts'
import BaseButton from '@/components/BaseButton.vue'
import { Eye, LogIn } from 'lucide-vue-next'

const props = defineProps<{
  media: TmdbMedia
}>()

const authStore = useAuthStore()
const diaryStore = useDiaryStore()
const uiStore = useUiStore()

const mediaType = computed(() => ('title' in props.media ? 'movie' : 'tv'))
const title = computed(() => ('title' in props.media ? props.media.title : props.media.name))
const entry = computed(() => diaryStore.findEntry(mediaType.value, props.media.id))

const rating = ref<number | null>(null)
const comment = ref('')
const saving = ref(false)

watch(
  entry,
  (value) => {
    rating.value = value?.rating ?? null
    comment.value = value?.comment ?? ''
  },
  { immediate: true },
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
        mediaType: mediaType.value,
        tmdbId: props.media.id,
        title: title.value,
        posterPath: props.media.poster_path,
        rating: rating.value,
        comment: comment.value,
      }),
    successMessage,
  )

const remove = () => {
  if (!window.confirm('Retirer ce titre du journal ? La note et le commentaire seront perdus.')) {
    return
  }
  return run(() => diaryStore.remove(mediaType.value, props.media.id), 'Retiré du journal')
}
</script>

<template>
  <section class="mt-6 border-t border-gray-700 pt-6" aria-label="Journal">
    <BaseButton v-if="!authStore.isAuthenticated" to="/login" variant="text" :icon="LogIn">
      Se connecter pour l’ajouter au journal
    </BaseButton>
    <p v-else-if="diaryStore.loading">Chargement...</p>
    <p v-else-if="diaryStore.error" class="text-red-400">{{ diaryStore.error }}</p>
    <BaseButton v-else-if="!entry" :icon="Eye" :loading="saving" @click="save('Ajouté au journal')">
      Marquer comme vu
    </BaseButton>
    <form v-else class="flex flex-col gap-4" @submit.prevent="save('Journal mis à jour')">
      <p class="flex items-center gap-2 font-semibold">
        <Eye class="w-5 h-5" /> Vu le {{ formatDate(entry.watchedAt) }}
      </p>
      <label class="flex flex-col gap-1">
        Note (optionnelle)
        <select
          v-model="rating"
          class="w-40 rounded border border-gray-300 bg-gray-900 px-3 py-2 focus:border-blue-500 focus:outline-none"
        >
          <option :value="null">Pas de note</option>
          <option v-for="n in 10" :key="n" :value="n">{{ n }} / 10</option>
        </select>
      </label>
      <label class="flex flex-col gap-1">
        Commentaire (optionnel)
        <textarea
          v-model="comment"
          rows="3"
          maxlength="2000"
          class="w-full rounded border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none"
        ></textarea>
      </label>
      <div class="flex flex-wrap gap-2">
        <BaseButton type="submit" :loading="saving">Enregistrer</BaseButton>
        <BaseButton variant="text" :disabled="saving" @click="remove"
          >Retirer du journal</BaseButton
        >
      </div>
    </form>
  </section>
</template>
