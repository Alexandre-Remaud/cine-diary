<script setup lang="ts">
import { computed, ref } from 'vue'
import type { DiaryDates } from '@shared/types/diary.d.ts'
import BaseButton from '@/components/BaseButton.vue'
import { formatDate, fromDay, toDay } from '@/utils/date'
import { CalendarDays, Eye } from '@lucide/vue'

const props = defineProps<{
  dates: DiaryDates
  seen: 'vu' | 'vue'
  saving: boolean
  // Only tells the dates
  readonly?: boolean
  // Resolves to false when the dates could not be saved
  save: (dates: DiaryDates) => Promise<boolean>
}>()

const wasRewatched = computed(() => props.dates.firstWatchedAt !== props.dates.lastWatchedAt)
const heading = computed(() => {
  const { lastWatchedAt } = props.dates
  const seen = props.seen === 'vu' ? 'Vu' : 'Vue'
  if (!lastWatchedAt) return `${seen}, date inconnue`
  return `${wasRewatched.value ? `Re${props.seen}` : seen} le ${formatDate(lastWatchedAt)}`
})

const editing = defineModel<boolean>('editing', { default: false })
const lastDay = ref('')
const firstDay = ref('')
// About the only viewing, or about the first one once rewatched
const isUnknown = ref(false)
const error = ref<string | null>(null)
const today = ref('')

const edit = () => {
  const { firstWatchedAt, lastWatchedAt } = props.dates
  today.value = toDay(new Date().toISOString())
  lastDay.value = lastWatchedAt ? toDay(lastWatchedAt) : ''
  firstDay.value = firstWatchedAt ? toDay(firstWatchedAt) : ''
  isUnknown.value = !firstWatchedAt
  error.value = null
  editing.value = true
}

// An untouched day keeps its time, which orders the viewings of a same day
const resolve = (day: string, saved: string | null) =>
  saved && toDay(saved) === day ? saved : fromDay(day)

const getDates = (): DiaryDates | null => {
  if (!wasRewatched.value) {
    if (isUnknown.value) return { firstWatchedAt: null, lastWatchedAt: null }
    if (!lastDay.value) return null
    const date = resolve(lastDay.value, props.dates.lastWatchedAt)
    return { firstWatchedAt: date, lastWatchedAt: date }
  }
  if (!lastDay.value || (!isUnknown.value && !firstDay.value)) return null
  const lastWatchedAt = resolve(lastDay.value, props.dates.lastWatchedAt)
  if (isUnknown.value) return { firstWatchedAt: null, lastWatchedAt }
  const firstWatchedAt = resolve(firstDay.value, props.dates.firstWatchedAt)
  const isUntouched =
    firstWatchedAt === props.dates.firstWatchedAt && lastWatchedAt === props.dates.lastWatchedAt
  // Moved to the same day, the two viewings become one
  if (firstDay.value === lastDay.value && !isUntouched) {
    return { firstWatchedAt: lastWatchedAt, lastWatchedAt }
  }
  return { firstWatchedAt, lastWatchedAt }
}

const submit = async () => {
  const dates = getDates()
  if (!dates) {
    error.value = 'Choisissez une date, ou cochez «\u00a0Je ne sais plus\u00a0».'
    return
  }
  const { firstWatchedAt, lastWatchedAt } = dates
  if (firstWatchedAt && lastWatchedAt && firstWatchedAt > lastWatchedAt) {
    error.value = 'Le premier visionnage doit précéder le dernier.'
    return
  }
  error.value = null
  if (await props.save(dates)) editing.value = false
}

const inputClasses =
  'field bg-ground min-h-11 rounded-lg px-3 font-normal scheme-dark disabled:opacity-40'
</script>

<template>
  <div>
    <div class="flex flex-wrap items-center gap-x-4 gap-y-1">
      <p class="title flex items-center gap-2.5 text-2xl sm:text-3xl">
        <Eye class="text-accent size-6 shrink-0" />{{ heading }}
      </p>
      <button
        v-if="!readonly && !editing"
        type="button"
        class="text-muted hover:text-ink inline-flex min-h-11 items-center gap-1.5 text-[0.9375rem] font-semibold transition-colors disabled:opacity-50"
        :disabled="saving"
        @click="edit"
      >
        <CalendarDays class="size-4" />
        <!-- Shortened on phones, to stay beside the date -->
        <span
          >Changer<span class="max-sm:sr-only">{{
            wasRewatched ? ' les dates' : ' la date'
          }}</span></span
        >
      </button>
    </div>
    <p v-if="wasRewatched" class="text-muted text-[0.9375rem]">
      {{
        dates.firstWatchedAt
          ? `Premier visionnage le ${formatDate(dates.firstWatchedAt)}`
          : 'Date du premier visionnage inconnue'
      }}
    </p>
    <form
      v-if="editing && !readonly"
      class="mt-4 flex flex-col gap-4"
      novalidate
      @submit.prevent="submit"
    >
      <div class="flex flex-wrap gap-4">
        <label class="flex flex-col gap-2 font-semibold">
          {{ wasRewatched ? 'Dernier visionnage' : 'Date du visionnage' }}
          <input
            v-model="lastDay"
            type="date"
            min="1900-01-01"
            :max="today"
            :disabled="!wasRewatched && isUnknown"
            :class="inputClasses"
          />
        </label>
        <label v-if="wasRewatched" class="flex flex-col gap-2 font-semibold">
          Premier visionnage
          <input
            v-model="firstDay"
            type="date"
            min="1900-01-01"
            :max="lastDay || today"
            :disabled="isUnknown"
            :class="inputClasses"
          />
        </label>
      </div>
      <label class="inline-flex min-h-11 cursor-pointer items-center gap-2 self-start">
        <input v-model="isUnknown" type="checkbox" class="accent-accent size-4" />
        {{ wasRewatched ? 'Je ne sais plus pour le premier' : 'Je ne sais plus' }}
      </label>
      <p v-if="error" role="alert" class="text-danger">{{ error }}</p>
      <div class="flex flex-wrap gap-2">
        <BaseButton type="submit" size="sm" :loading="saving">Valider</BaseButton>
        <BaseButton variant="text" size="sm" :disabled="saving" @click="editing = false">
          Annuler
        </BaseButton>
      </div>
    </form>
  </div>
</template>
