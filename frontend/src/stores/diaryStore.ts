import { defineStore } from 'pinia'
import api from '@/plugins/axios'
import { useAuthStore } from '@/stores/authStore'
import type { DiaryEntry, DiaryTarget } from '@shared/types/diary.d.ts'

type DiaryInput = Omit<DiaryEntry, 'firstWatchedAt' | 'lastWatchedAt'>

const isSameTarget = (a: DiaryTarget, b: DiaryTarget) =>
  a.mediaType === b.mediaType && a.tmdbId === b.tmdbId && a.seasonNumber === b.seasonNumber

const getUrl = ({ mediaType, tmdbId, seasonNumber }: DiaryTarget) =>
  `/diary/${mediaType}/${tmdbId}` + (seasonNumber === null ? '' : `/season/${seasonNumber}`)

export const useDiaryStore = defineStore('diary', {
  state: () => ({
    entries: [] as DiaryEntry[],
    loading: false,
    userId: null as number | null,
    error: null as string | null,
  }),

  getters: {
    findEntry: (state) => (target: DiaryTarget) =>
      state.entries.find((entry) => isSameTarget(entry, target)),
  },

  actions: {
    async load() {
      // Kept from the previous visit, so that the page can restore its scroll position,
      // but never shown to another user
      const userId = useAuthStore().user?.id ?? null
      if (userId !== this.userId) this.entries = []
      this.userId = userId
      this.loading = true
      this.error = null
      try {
        const res = await api.get<DiaryEntry[]>('/diary')
        this.entries = res.data
      } catch {
        this.error = 'Erreur lors du chargement du journal'
      } finally {
        this.loading = false
      }
    },

    async save(input: DiaryInput) {
      const { title, posterPath, rating, comment } = input
      const body = { title, posterPath, rating, comment }
      const res = await api.put<DiaryEntry>(getUrl(input), body)
      const index = this.entries.findIndex((entry) => isSameTarget(entry, input))
      if (index === -1) this.entries.unshift(res.data)
      else this.entries[index] = res.data
    },

    async rewatch(target: DiaryTarget) {
      const res = await api.post<DiaryEntry>(`${getUrl(target)}/rewatch`)
      this.entries = this.entries.map((entry) => (isSameTarget(entry, target) ? res.data : entry))
    },

    async remove(target: DiaryTarget) {
      await api.delete(getUrl(target))
      this.entries = this.entries.filter((entry) => !isSameTarget(entry, target))
    },
  },
})
