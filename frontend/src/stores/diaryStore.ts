import { defineStore } from 'pinia'
import api from '@/plugins/axios'
import { useAuthStore } from '@/stores/authStore'
import { useProgressStore } from '@/stores/progressStore'
import { useWatchlistStore } from '@/stores/watchlistStore'
import type { DiaryDates, DiaryEntry, DiaryTarget } from '@shared/types/diary.d.ts'

// A rating or a comment left out is not changed
type DiaryInput = DiaryTarget &
  Pick<DiaryEntry, 'title' | 'posterPath'> &
  Partial<Pick<DiaryEntry, 'rating' | 'comment'>>

const isSameTarget = (a: DiaryTarget, b: DiaryTarget) =>
  a.mediaType === b.mediaType && a.tmdbId === b.tmdbId && a.seasonNumber === b.seasonNumber

const getUrl = ({ mediaType, tmdbId, seasonNumber }: DiaryTarget) =>
  `/diary/${mediaType}/${tmdbId}` + (seasonNumber === null ? '' : `/season/${seasonNumber}`)

// The order of the API, once a date has changed: the latest viewing first, the unknown dates last
const sortByLastViewing = (entries: DiaryEntry[]) =>
  [...entries].sort((a, b) => (b.lastWatchedAt ?? '').localeCompare(a.lastWatchedAt ?? ''))

// Only the latest request counts, and none does once an entry has changed in the meantime
let latestRequest = 0

export const useDiaryStore = defineStore('diary', {
  state: () => ({
    entries: [] as DiaryEntry[],
    loading: false,
    // Whether `entries` are really the ones of the user
    loaded: false,
    userId: null as number | null,
    error: null as string | null,
    // Just added, and to be rated next: its form opens by itself
    toRate: null as DiaryTarget | null,
  }),

  getters: {
    findEntry: (state) => (target: DiaryTarget) =>
      state.entries.find((entry) => isSameTarget(entry, target)),
    isToRate: (state) => (target: DiaryTarget) =>
      !!state.toRate && isSameTarget(state.toRate, target),
  },

  actions: {
    async load() {
      // Kept from the previous visit, so that the page can restore its scroll position,
      // but never shown to another user
      const userId = useAuthStore().user?.id ?? null
      if (userId === this.userId && this.loading) return
      if (userId !== this.userId) {
        this.entries = []
        this.loaded = false
      }
      this.userId = userId
      const request = ++latestRequest
      this.loading = true
      this.error = null
      try {
        const res = await api.get<DiaryEntry[]>('/diary')
        if (request !== latestRequest) return
        this.entries = res.data
        this.loaded = true
      } catch {
        if (request !== latestRequest) return
        this.error = 'Erreur lors du chargement du journal'
      } finally {
        if (request === latestRequest) this.loading = false
      }
    },

    dropLoad() {
      latestRequest++
      this.loading = false
    },

    async save(input: DiaryInput) {
      const { title, posterPath, rating, comment } = input
      const body = { title, posterPath, rating, comment }
      const res = await api.put<DiaryEntry>(getUrl(input), body)
      this.dropLoad()
      const index = this.entries.findIndex((entry) => isSameTarget(entry, input))
      if (index === -1) this.entries.unshift(res.data)
      else this.entries[index] = res.data
      // The API does the same
      if (input.seasonNumber === null) useWatchlistStore().forget(input.mediaType, input.tmdbId)
      if (input.mediaType === 'movie') return
      if (input.seasonNumber === null) useProgressStore().forget(input.tmdbId)
      else if (index === -1) useProgressStore().load()
    },

    async rewatch(target: DiaryTarget) {
      const res = await api.post<DiaryEntry>(`${getUrl(target)}/rewatch`)
      this.dropLoad()
      this.entries = sortByLastViewing(
        this.entries.map((entry) => (isSameTarget(entry, target) ? res.data : entry)),
      )
    },

    async setDates(target: DiaryTarget, { firstWatchedAt, lastWatchedAt }: DiaryDates) {
      const dates = { firstWatchedAt, lastWatchedAt }
      const res = await api.put<DiaryEntry>(`${getUrl(target)}/dates`, dates)
      this.dropLoad()
      this.entries = sortByLastViewing(
        this.entries.map((entry) => (isSameTarget(entry, target) ? res.data : entry)),
      )
    },

    async remove(target: DiaryTarget) {
      await api.delete(getUrl(target))
      this.dropLoad()
      this.entries = this.entries.filter((entry) => !isSameTarget(entry, target))
    },
  },
})
