import { defineStore } from 'pinia'
import api from '@/plugins/axios'
import type { TmdbMedia, TmdbSearchPage, TmdbSearchType } from '@shared/types/tmdb.d.ts'
import { getMediaKey } from '@/utils/media'

// Only the answer to the latest request counts: a slower, older one must not replace it
let latestRequest = 0

export const useSearchStore = defineStore('search', {
  state: () => ({
    query: '',
    type: 'all' as TmdbSearchType,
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
    async search(query: string, type: TmdbSearchType) {
      // Coming back from a detail page: the results are still there
      if (query === this.query && type === this.type && !this.error) return
      this.query = query
      this.type = type
      this.page = 0
      this.totalPages = 0
      if (query) return this.loadNextPage()
      latestRequest++
      this.results = []
      this.loading = false
      this.error = null
    },

    async loadNextPage() {
      const request = ++latestRequest
      const page = this.page + 1
      this.loading = true
      this.error = null
      try {
        const { data } = await api.get<TmdbSearchPage>('/tmdb/search', {
          params: { query: this.query, type: this.type, page },
        })
        if (request !== latestRequest) return
        // TMDB can return the same title on two pages
        const known = new Set(page === 1 ? [] : this.results.map(getMediaKey))
        const added = data.results.filter((media) => !known.has(getMediaKey(media)))
        this.results = page === 1 ? added : [...this.results, ...added]
        this.page = page
        this.totalPages = data.totalPages
      } catch {
        if (request !== latestRequest) return
        if (page === 1) this.results = []
        this.error = 'La recherche a échoué. Réessayez dans un instant.'
      } finally {
        if (request === latestRequest) this.loading = false
      }
    },
  },
})
