import { defineStore } from 'pinia'
import { isOrigin, ORIGIN_GROUPS } from '@/utils/origins'

const STORAGE_KEY = 'catalogue-origins'

// Where the movies and shows of the catalogue come from: groups and country codes, kept on this
// device. Empty for everywhere.
export const useOriginStore = defineStore('origin', {
  state: () => ({
    origins: (window.localStorage?.getItem(STORAGE_KEY) ?? '').split(',').filter(isOrigin),
  }),

  getters: {
    // The countries, as the API expects them
    param: (state) => {
      const codes = state.origins.flatMap(
        (origin) => ORIGIN_GROUPS.find(({ value }) => value === origin)?.countries ?? origin,
      )
      return [...new Set(codes)].sort().join(',')
    },
  },

  actions: {
    choose(origins: string[]) {
      this.origins = origins
      window.localStorage?.setItem(STORAGE_KEY, origins.join(','))
    },
    toggle(origin: string) {
      if (this.origins.includes(origin)) {
        return this.choose(this.origins.filter((other) => other !== origin))
      }
      // The last choice wins: a country narrows the groups it is in, a group takes its countries in
      const group = ORIGIN_GROUPS.find(({ value }) => value === origin)
      const overlaps = group
        ? group.countries
        : ORIGIN_GROUPS.filter(({ countries }) => countries.includes(origin)).map(
            ({ value }) => value,
          )
      this.choose([...this.origins.filter((other) => !overlaps.includes(other)), origin])
    },
  },
})
