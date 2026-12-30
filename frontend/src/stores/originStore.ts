import { defineStore } from 'pinia'
import type { TmdbOrigin } from '@shared/types/tmdb.d.ts'
import { ORIGINS } from '@/utils/origins'

const STORAGE_KEY = 'catalogue-origins'

// In the order of the list, so that the same choice always gives the same request
const sortOrigins = (chosen: string[]): TmdbOrigin[] =>
  ORIGINS.map(({ value }) => value).filter((value) => chosen.includes(value))

// Where the movies and shows of the catalogue come from, kept on this device. Empty for everywhere.
export const useOriginStore = defineStore('origin', {
  state: () => ({
    origins: sortOrigins((window.localStorage?.getItem(STORAGE_KEY) ?? '').split(',')),
  }),

  getters: {
    // As the API expects it
    param: (state) => state.origins.join(','),
  },

  actions: {
    choose(origins: TmdbOrigin[]) {
      this.origins = sortOrigins(origins)
      window.localStorage?.setItem(STORAGE_KEY, this.param)
    },
    toggle(origin: TmdbOrigin) {
      this.choose(
        this.origins.includes(origin)
          ? this.origins.filter((other) => other !== origin)
          : [...this.origins, origin],
      )
    },
  },
})
