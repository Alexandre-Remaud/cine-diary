import { computed, onBeforeUnmount, ref, shallowRef } from 'vue'
import type { AxiosError } from 'axios'
import type { ImportBatch, ImportMatch, ImportResult } from '@shared/types/import.d.ts'
import api, { formErrorMessage } from '@/plugins/axios'
import { useDiaryStore } from '@/stores/diaryStore'
import { useProgressStore } from '@/stores/progressStore'
import { useWatchlistStore } from '@/stores/watchlistStore'
import { toEntries } from '@/utils/import/entries'
import { readExport } from '@/utils/import/files'
import type { ImportTitle } from '@/utils/import/titles'

// The most that the API takes at once
const MATCH_SIZE = 20
const SAVE_SIZE = 100
const RETRY_DELAYS = [2000, 8000]

const chunk = <T>(items: T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, i) =>
    items.slice(i * size, (i + 1) * size),
  )

// The file is read here, and only its titles are sent, a few at a time
export function useImport() {
  const step = ref<'choose' | 'reading' | 'matching' | 'ready' | 'saving' | 'done'>('choose')
  const error = ref<string | null>(null)
  const titles = shallowRef<ImportTitle[]>([])
  const matches = shallowRef<(ImportMatch | null)[]>([])
  const result = ref<ImportResult | null>(null)

  // Leaving the page, or choosing another file, stops the search under way
  let run = 0
  onBeforeUnmount(() => run++)

  const entries = computed(() =>
    toEntries(matches.value.map((match, index) => ({ title: titles.value[index]!, match }))),
  )

  const post = async <T>(url: string, body: object): Promise<T> => {
    for (const delay of [...RETRY_DELAYS, null]) {
      try {
        return (await api.post<T>(url, body, { errorInForm: true })).data
      } catch (e) {
        const status = (e as AxiosError).response?.status
        const isPassing = !status || status === 429 || status >= 500
        if (!isPassing || delay === null) throw e
        await new Promise((resolve) => setTimeout(resolve, delay))
      }
    }
    throw new Error('unreachable')
  }

  const reset = () => {
    run++
    step.value = 'choose'
    error.value = null
    titles.value = []
    matches.value = []
    result.value = null
  }

  const choose = async (files: File[]) => {
    reset()
    const current = run
    step.value = 'reading'
    const found = await readExport(files).catch(() => [])
    if (current !== run) return
    if (!found.length) {
      step.value = 'choose'
      error.value =
        'Aucun film ni aucune série dans ce fichier. Choisissez le .zip de Letterboxd ou de Trakt, sans le modifier.'
      return
    }
    titles.value = found
    await match()
  }

  // Goes on from where it stopped, after an error
  const match = async () => {
    const current = run
    step.value = 'matching'
    error.value = null
    try {
      while (matches.value.length < titles.value.length) {
        const start = matches.value.length
        const batch = titles.value
          .slice(start, start + MATCH_SIZE)
          .map(({ mediaType, tmdbId, title, year }) => ({ mediaType, tmdbId, title, year }))
        const found = await post<(ImportMatch | null)[]>('/import/match', { titles: batch })
        if (current !== run) return
        matches.value = [...matches.value, ...found]
      }
      step.value = 'ready'
    } catch (e) {
      if (current === run) error.value = formErrorMessage(e)
    }
  }

  // The API ignores what is already there, so that an import cut short can start again
  const save = async () => {
    const { progress, diary, watchlist } = entries.value.batch
    const empty: ImportBatch = { progress: [], diary: [], watchlist: [] }
    const batches = [
      // First: the API refuses the progress of a show already in the diary
      ...chunk(progress, SAVE_SIZE).map((items) => ({ ...empty, progress: items })),
      ...chunk(diary, SAVE_SIZE).map((items) => ({ ...empty, diary: items })),
      ...chunk(watchlist, SAVE_SIZE).map((items) => ({ ...empty, watchlist: items })),
    ]
    const total = { progress: 0, diary: 0, watchlist: 0, kept: 0 }
    step.value = 'saving'
    error.value = null
    try {
      for (const batch of batches) {
        const added = await post<ImportResult>('/import', batch)
        for (const key of Object.keys(total) as (keyof ImportResult)[]) total[key] += added[key]
      }
      result.value = total
      step.value = 'done'
    } catch (e) {
      error.value = formErrorMessage(e)
      step.value = 'ready'
    }
    useDiaryStore().load()
    useProgressStore().load()
    useWatchlistStore().load()
  }

  return { step, error, titles, matches, entries, result, choose, match, save, reset }
}
