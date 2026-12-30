import { defineStore } from 'pinia'
import api from '@/plugins/axios'
import { useAuthStore } from '@/stores/authStore'
import type { DiaryMediaType } from '@shared/types/diary.d.ts'
import type { WatchlistEntry } from '@shared/types/watchlist.d.ts'

export const useWatchlistStore = defineStore('watchlist', {
  state: () => ({
    entries: [] as WatchlistEntry[],
    loading: false,
    userId: null as number | null,
    error: null as string | null,
  }),

  getters: {
    includes: (state) => (mediaType: DiaryMediaType, tmdbId: number) =>
      state.entries.some((entry) => entry.mediaType === mediaType && entry.tmdbId === tmdbId),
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
        const res = await api.get<WatchlistEntry[]>('/watchlist')
        this.entries = res.data
      } catch {
        this.error = 'Erreur lors du chargement de la liste à voir'
      } finally {
        this.loading = false
      }
    },

    async add({ mediaType, tmdbId, ...body }: Omit<WatchlistEntry, 'addedAt'>) {
      const res = await api.put<WatchlistEntry>(`/watchlist/${mediaType}/${tmdbId}`, body)
      this.forget(mediaType, tmdbId)
      this.entries.unshift(res.data)
    },

    async remove(mediaType: DiaryMediaType, tmdbId: number) {
      await api.delete(`/watchlist/${mediaType}/${tmdbId}`)
      this.forget(mediaType, tmdbId)
    },

    // Without a request: the API already takes a title out of the list once it is watched
    forget(mediaType: DiaryMediaType, tmdbId: number) {
      this.entries = this.entries.filter(
        (entry) => entry.mediaType !== mediaType || entry.tmdbId !== tmdbId,
      )
    },
  },
})
