import { defineStore } from 'pinia'
import api from '@/plugins/axios'
import type { TmdbMedia, TmdbSearchPage } from '@shared/types/tmdb.d.ts'
import { getMediaKey } from '@/utils/media'

export type GenreSort = 'popular' | 'top'

export interface GenreList {
  type: 'movie' | 'tv'
  genre: number
  sort: GenreSort
  // Those of the origin store, empty for everywhere
  origin: string
}

// Only the answer to the latest request counts: a slower, older one must not replace it
let latestRequest = 0

export const useGenreStore = defineStore('genre', {
  state: () => ({
    list: null as GenreList | null,
    results: [] as TmdbMedia[],
    page: 0,
    totalPages: 0,
    loading: false,
    error: null as string | null,
  }),

  getters: {
    hasMore: (state) => state.page < state.totalPages,
  },

  actions: {
    async open(list: GenreList) {
      // Coming back from a detail page: the titles are still there
      if (JSON.stringify(list) === JSON.stringify(this.list) && !this.error) return
      this.list = list
      this.results = []
      this.page = 0
      this.totalPages = 0
      return this.loadNextPage()
    },

    async loadNextPage() {
      if (!this.list) return
      const request = ++latestRequest
      const { type, genre, sort, origin } = this.list
      const page = this.page + 1
      this.loading = true
      this.error = null
      try {
        const { data } = await api.get<TmdbSearchPage>(`/tmdb/discover/${type}`, {
          params: { genre, sort, page, ...(origin && { origin }) },
        })
        if (request !== latestRequest) return
        // TMDB can return the same title on two pages
        const known = new Set(this.results.map(getMediaKey))
        const added = data.results.filter((media) => !known.has(getMediaKey(media)))
        this.results = [...this.results, ...added]
        this.page = page
        this.totalPages = data.totalPages
      } catch {
        if (request !== latestRequest) return
        this.error = 'Le chargement a échoué. Réessayez dans un instant.'
      } finally {
        if (request === latestRequest) this.loading = false
      }
    },
  },
})
