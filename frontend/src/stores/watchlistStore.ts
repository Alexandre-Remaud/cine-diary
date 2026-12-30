import { defineStore } from 'pinia'
import api from '@/plugins/axios'
import { useAuthStore } from '@/stores/authStore'
import { useProgressStore } from '@/stores/progressStore'
import type { DiaryMediaType } from '@shared/types/diary.d.ts'
import type { WatchlistEntry } from '@shared/types/watchlist.d.ts'

// Only the latest request counts, and none does once an entry has changed in the meantime
let latestRequest = 0

export const useWatchlistStore = defineStore('watchlist', {
  state: () => ({
    entries: [] as WatchlistEntry[],
    loading: false,
    // Whether `entries` are really the ones of the user
    loaded: false,
    userId: null as number | null,
    error: null as string | null,
  }),

  getters: {
    // Without the shows already started, which stay in the list: they show up again if their first
    // episode is unticked
    toWatch: (state) => {
      const progressStore = useProgressStore()
      return state.entries.filter(
        ({ mediaType, tmdbId }) => mediaType === 'movie' || !progressStore.isStarted(tmdbId),
      )
    },
    includes: (state) => (mediaType: DiaryMediaType, tmdbId: number) =>
      state.entries.some((entry) => entry.mediaType === mediaType && entry.tmdbId === tmdbId),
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
        const res = await api.get<WatchlistEntry[]>('/watchlist')
        if (request !== latestRequest) return
        this.entries = res.data
        this.loaded = true
      } catch {
        if (request !== latestRequest) return
        this.error = 'Erreur lors du chargement de la liste à voir'
      } finally {
        if (request === latestRequest) this.loading = false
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
      latestRequest++
      this.loading = false
      this.entries = this.entries.filter(
        (entry) => entry.mediaType !== mediaType || entry.tmdbId !== tmdbId,
      )
    },
  },
})
