import { defineStore } from 'pinia'
import api from '@/plugins/axios'
import { useAuthStore } from '@/stores/authStore'
import type { ProgressEntry } from '@shared/types/progress.d.ts'

type ProgressInput = Pick<
  ProgressEntry,
  'tmdbId' | 'title' | 'posterPath' | 'seasonNumber' | 'episodeNumber'
>

// Only the latest request counts, and none does once an entry has changed in the meantime
let latestRequest = 0

export const useProgressStore = defineStore('progress', {
  state: () => ({
    entries: [] as ProgressEntry[],
    loading: false,
    // Whether `entries` are really the ones of the user
    loaded: false,
    userId: null as number | null,
    error: null as string | null,
  }),

  getters: {
    findEntry: (state) => (tmdbId: number) =>
      state.entries.find((entry) => entry.tmdbId === tmdbId),
    // In the middle of a season, or abandoned. Whole seasons do not count: marking one as watched
    // keeps the show in the watchlist.
    isStarted: (state) => (tmdbId: number) =>
      state.entries.some(
        (entry) =>
          entry.tmdbId === tmdbId && (!!entry.episodeNumber || entry.status === 'abandoned'),
      ),
    abandoned: (state) => state.entries.filter(({ status }) => status === 'abandoned'),
  },

  actions: {
    async load() {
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
        const res = await api.get<ProgressEntry[]>('/progress')
        if (request !== latestRequest) return
        this.entries = res.data
        this.loaded = true
      } catch {
        if (request !== latestRequest) return
        this.error = 'Erreur lors du chargement des séries en cours'
      } finally {
        if (request === latestRequest) this.loading = false
      }
    },

    async save({ tmdbId, ...body }: ProgressInput) {
      const res = await api.put<ProgressEntry>(`/progress/${tmdbId}`, body)
      this.forget(tmdbId)
      this.entries.unshift(res.data)
      return res.data
    },

    // Puts back an entry as it was, to undo a change
    async restore({
      tmdbId,
      title,
      posterPath,
      seasonNumber,
      episodeNumber,
      status,
    }: ProgressEntry) {
      await this.save({ tmdbId, title, posterPath, seasonNumber, episodeNumber })
      if (status === 'abandoned') await this.abandon(tmdbId)
    },

    async abandon(tmdbId: number) {
      const res = await api.put<ProgressEntry>(`/progress/${tmdbId}/abandoned`)
      this.forget(tmdbId)
      this.entries.unshift(res.data)
    },

    async resume(tmdbId: number) {
      const res = await api.delete<ProgressEntry>(`/progress/${tmdbId}/abandoned`)
      this.forget(tmdbId)
      this.entries.unshift(res.data)
    },

    async remove(tmdbId: number) {
      await api.delete(`/progress/${tmdbId}`)
      this.forget(tmdbId)
    },

    // Without a request: the API already does it once the whole show is watched
    forget(tmdbId: number) {
      latestRequest++
      this.loading = false
      this.entries = this.entries.filter((entry) => entry.tmdbId !== tmdbId)
    },
  },
})
