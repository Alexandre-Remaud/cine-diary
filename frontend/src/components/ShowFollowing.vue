<script setup lang="ts">
import { computed } from 'vue'
import BaseButton from '@/components/BaseButton.vue'
import { useAbandon } from '@/composables/useAbandon'
import { useAuthStore } from '@/stores/authStore'
import { useProgressStore } from '@/stores/progressStore'
import { getStopLabel } from '@/utils/media'
import { CirclePause, Play } from '@lucide/vue'

// Stops following a show from its page, or starts again where it was left
const props = defineProps<{
  tmdbId: number
}>()

const authStore = useAuthStore()
const progressStore = useProgressStore()
const { saving, abandon, resume, erase } = useAbandon()

const entry = computed(() =>
  authStore.isAuthenticated ? progressStore.findEntry(props.tmdbId) : undefined,
)
</script>

<template>
  <section
    v-if="entry?.status === 'abandoned'"
    class="bg-surface mt-8 w-full max-w-2xl rounded-xl p-5 md:p-7"
    aria-label="Série abandonnée"
  >
    <h2 class="title flex items-center gap-2.5 text-3xl">
      <CirclePause class="text-accent size-6 shrink-0" />Série abandonnée
    </h2>
    <p class="text-muted mt-2">{{ getStopLabel(entry) }}</p>
    <div class="mt-5 flex flex-wrap gap-2">
      <BaseButton :icon="Play" :loading="saving" @click="resume(entry)">Reprendre</BaseButton>
      <BaseButton variant="text" :disabled="saving" @click="erase(entry)">
        Effacer la progression
      </BaseButton>
    </div>
  </section>
  <BaseButton
    v-else-if="entry && entry.status !== 'finished'"
    variant="ghost"
    size="lg"
    :icon="CirclePause"
    :loading="saving"
    @click="abandon(entry)"
  >
    Abandonner la série
  </BaseButton>
</template>
