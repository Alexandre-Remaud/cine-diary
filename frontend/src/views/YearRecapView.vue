<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import type { OwnRecap } from '@shared/types/recap.d.ts'
import BaseButton from '@/components/BaseButton.vue'
import BaseSelect from '@/components/BaseSelect.vue'
import RecapDetails from '@/components/RecapDetails.vue'
import RecapSharing from '@/components/RecapSharing.vue'
import RetryError from '@/components/RetryError.vue'
import { usePageTitle } from '@/composables/usePageTitle'
import { useRecap } from '@/composables/useRecap'
import { useDiaryStore } from '@/stores/diaryStore'
import { getYears } from '@/utils/diaryStats'
import { ArrowLeft } from '@lucide/vue'

const props = defineProps<{
  year: number
}>()

const router = useRouter()
const diaryStore = useDiaryStore()
const { recap, error, load } = useRecap<OwnRecap>(String(props.year))
usePageTitle(() => `Mon année ${props.year}`)

const isEmpty = computed(() => recap.value?.months.every((count) => !count))
const years = computed(() =>
  [...new Set([props.year, ...getYears(diaryStore.entries)])]
    .sort((a, b) => b - a)
    .map((value) => ({ value, label: String(value) })),
)
const selected = computed({
  get: () => props.year,
  // The page is created again for each address
  set: (year) => router.push({ name: 'YearRecap', params: { year } }),
})

onMounted(() => diaryStore.load())
</script>

<template>
  <div class="gutter flex flex-1 flex-col pt-10 pb-8 md:pt-14">
    <h1 class="title text-7xl md:text-9xl">Mon année {{ year }}</h1>
    <div class="mt-6 flex flex-wrap items-center gap-3">
      <BaseButton to="/journal/bilan" variant="secondary" :icon="ArrowLeft">Bilan</BaseButton>
      <BaseSelect v-model="selected" :options="years" aria-label="Année" />
    </div>

    <RetryError v-if="error" :message="error" class="mt-8" @retry="load" />
    <p v-else-if="!recap" class="text-muted mt-8 animate-pulse" role="status">
      Calcul du bilan… La première fois peut prendre quelques secondes.
    </p>
    <p v-else-if="isEmpty && !recap.shareToken" class="text-muted mt-8 max-w-prose text-lg">
      Rien en {{ year }}. Seuls les titres du journal avec une date de visionnage comptent.
    </p>
    <template v-else>
      <RecapDetails :recap="recap" class="mt-10" />
      <RecapSharing v-model:token="recap.shareToken" :year="year" class="mt-6" />
    </template>
  </div>
</template>
