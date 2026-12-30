import { defineStore } from 'pinia'
import api from '@/plugins/axios'
import type { DiaryEntry, DiaryMediaType } from '@shared/types/diary.d.ts'

const isSameMedia = (entry: DiaryEntry, mediaType: DiaryMediaType, tmdbId: number) =>
  entry.mediaType === mediaType && entry.tmdbId === tmdbId

export const useDiaryStore = defineStore('diary', {
  state: () => ({
    entries: [] as DiaryEntry[],
    loading: false,
    error: null as string | null,
  }),

  getters: {
    findEntry: (state) => (mediaType: DiaryMediaType, tmdbId: number) =>
      state.entries.find((entry) => isSameMedia(entry, mediaType, tmdbId)),
  },

  actions: {
    async load() {
      // Emptied first, so that the diary of a previous session never shows up
      this.entries = []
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

    async save({ mediaType, tmdbId, ...body }: Omit<DiaryEntry, 'watchedAt'>) {
      const res = await api.put<DiaryEntry>(`/diary/${mediaType}/${tmdbId}`, body)
      const index = this.entries.findIndex((entry) => isSameMedia(entry, mediaType, tmdbId))
      if (index === -1) this.entries.unshift(res.data)
      else this.entries[index] = res.data
    },

    async remove(mediaType: DiaryMediaType, tmdbId: number) {
      await api.delete(`/diary/${mediaType}/${tmdbId}`)
      this.entries = this.entries.filter((entry) => !isSameMedia(entry, mediaType, tmdbId))
    },
  },
})
