<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import BarChart from '@/components/BarChart.vue'
import BaseButton from '@/components/BaseButton.vue'
import BaseSelect from '@/components/BaseSelect.vue'
import DiaryFigures from '@/components/DiaryFigures.vue'
import LoadState from '@/components/LoadState.vue'
import { useDiaryStore } from '@/stores/diaryStore'
import {
  countByMonth,
  countByRating,
  getRecapYear,
  getYears,
  toMonthBars,
} from '@/utils/diaryStats'
import { ArrowLeft, CalendarDays } from '@lucide/vue'

const diaryStore = useDiaryStore()
const { entries } = storeToRefs(diaryStore)

const year = ref(new Date().getFullYear())
const years = computed(() =>
  getYears(entries.value).map((value) => ({ value, label: String(value) })),
)

const recapYear = computed(() => getRecapYear(entries.value))

const months = computed(() => toMonthBars(countByMonth(entries.value, year.value), year.value))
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
    <div class="mt-6 flex flex-wrap gap-3">
      <BaseButton to="/journal" variant="secondary" size="sm" :icon="ArrowLeft">
        Mon journal
      </BaseButton>
      <BaseButton
        v-if="entries.length"
        :to="{ name: 'YearRecap', params: { year: recapYear } }"
        size="sm"
        :icon="CalendarDays"
      >
        Mon année {{ recapYear }}
      </BaseButton>
    </div>

    <LoadState :store="diaryStore">
      <template #empty>
        <p class="text-muted mt-8 max-w-prose text-lg">
          Rien pour l’instant. Le bilan se remplira avec votre journal.
        </p>
      </template>

      <DiaryFigures :entries="entries" class="mt-10" />
      <div class="mt-12 grid gap-6 lg:grid-cols-2">
        <section class="bg-surface rounded-xl p-5 md:p-7">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <h2 class="title text-3xl">Visionnages par mois</h2>
            <BaseSelect v-model="year" :options="years" aria-label="Année" />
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
    </LoadState>
  </div>
</template>
