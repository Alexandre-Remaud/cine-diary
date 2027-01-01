<script setup lang="ts">
import { computed } from 'vue'
import BaseButton from '@/components/BaseButton.vue'
import RecapDetails from '@/components/RecapDetails.vue'
import RetryError from '@/components/RetryError.vue'
import { usePageTitle } from '@/composables/usePageTitle'
import { useRecap } from '@/composables/useRecap'
import { useAuthStore } from '@/stores/authStore'

const props = defineProps<{
  token: string
}>()

const authStore = useAuthStore()
const { recap, error, load } = useRecap(`shared/${encodeURIComponent(props.token)}`)

const title = computed(() => (recap.value ? `Bilan ${recap.value.year}` : 'Bilan'))
usePageTitle(() =>
  recap.value?.nickname ? `${title.value} · ${recap.value.nickname}` : title.value,
)
</script>

<template>
  <div class="gutter flex flex-1 flex-col pt-10 pb-8 md:pt-14">
    <p v-if="recap?.nickname" class="text-accent mb-2 text-xl font-semibold break-words">
      {{ recap.nickname }}
    </p>
    <h1 class="title text-7xl md:text-9xl">{{ title }}</h1>

    <RetryError v-if="error" :message="error" class="mt-8" @retry="load" />
    <p v-else-if="!recap" class="text-muted mt-8 animate-pulse" role="status">Chargement...</p>
    <template v-else>
      <RecapDetails :recap="recap" class="mt-10" />
      <div
        v-if="!authStore.isAuthenticated"
        class="bg-surface mt-6 flex flex-col items-start gap-5 rounded-xl p-5 md:p-7"
      >
        <p class="max-w-prose text-lg">
          Déjà vu est un journal de films et de séries&nbsp;: vos notes, vos épisodes en cours et
          votre liste à voir.
        </p>
        <BaseButton to="/">Découvrir Déjà vu</BaseButton>
      </div>
    </template>
  </div>
</template>
