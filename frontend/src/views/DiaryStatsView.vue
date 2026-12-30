<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import BarChart from '@/components/BarChart.vue'
import BaseButton from '@/components/BaseButton.vue'
import DiaryFigures from '@/components/DiaryFigures.vue'
import { useDiaryStore } from '@/stores/diaryStore'
import { countByMonth, countByRating, getYears } from '@/utils/diaryStats'
import { ArrowLeft } from '@lucide/vue'

const diaryStore = useDiaryStore()
const { entries, loading, error } = storeToRefs(diaryStore)

const year = ref(new Date().getFullYear())
const years = computed(() => getYears(entries.value))

const months = computed(() =>
  countByMonth(entries.value, year.value).map((value, month) => {
    const name = new Date(year.value, month).toLocaleDateString('fr-FR', { month: 'long' })
    return { label: name[0]!.toUpperCase(), name, value }
  }),
)
const viewingCount = computed(() => months.value.reduce((sum, { value }) => sum + value, 0))

const ratings = computed(() =>
  countByRating(entries.value).map((value, index) => ({
    label: String(index + 1),
    name: `Note ${index + 1}`,
    value,
  })),
)
const hasRatings = computed(() => ratings.value.some(({ value }) => value))

onMounted(() => diaryStore.load())
</script>

<template>
  <div class="gutter flex flex-1 flex-col pt-10 pb-8 md:pt-14">
    <h1 class="title text-7xl md:text-9xl">Bilan</h1>
    <BaseButton
      to="/journal"
      variant="secondary"
      size="sm"
      :icon="ArrowLeft"
      class="mt-6 self-start"
    >
      Mon journal
    </BaseButton>

    <p v-if="loading && !entries.length" class="text-muted mt-8 animate-pulse">Chargement...</p>
    <p v-else-if="error" class="text-danger mt-8">{{ error }}</p>
    <p v-else-if="!entries.length" class="text-muted mt-8 max-w-prose text-lg">
      Rien pour l’instant. Le bilan se remplira avec votre journal.
    </p>
    <template v-else>
      <DiaryFigures :entries="entries" class="mt-10" />
      <div class="mt-12 grid gap-6 lg:grid-cols-2">
        <section class="bg-surface rounded-xl p-5 md:p-7">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <h2 class="title text-3xl">Visionnages par mois</h2>
            <select
              v-model="year"
              aria-label="Année"
              class="bg-raised hover:bg-line min-h-11 cursor-pointer rounded-full border-r-12 border-transparent pl-4 font-semibold transition-colors"
            >
              <option v-for="option in years" :key="option" :value="option">{{ option }}</option>
            </select>
          </div>
          <p class="text-muted mt-2 mb-6">
            {{ viewingCount }} en {{ year }}, sans les dates inconnues
          </p>
          <BarChart :bars="months" />
        </section>
        <section class="bg-surface flex flex-col rounded-xl p-5 md:p-7">
          <h2 class="title flex min-h-11 items-center text-3xl">Mes notes</h2>
          <p class="text-muted mt-2 mb-6">
            {{ hasRatings ? 'Nombre de titres pour chaque note' : 'Aucune note pour l’instant' }}
          </p>
          <BarChart v-if="hasRatings" :bars="ratings" />
        </section>
      </div>
    </template>
  </div>
</template>
