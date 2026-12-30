import { defineStore } from 'pinia'
import { getCountryCodes, isOrigin } from '@/utils/origins'

const STORAGE_KEY = 'catalogue-origins'

// Where the movies and shows of the catalogue come from: groups and country codes, kept on this
// device. Empty for everywhere.
export const useOriginStore = defineStore('origin', {
  state: () => ({
    origins: (window.localStorage?.getItem(STORAGE_KEY) ?? '').split(',').filter(isOrigin),
  }),

  getters: {
    // The countries, as the API expects them
    param: (state) => getCountryCodes(state.origins).join(','),
  },

  actions: {
    choose(origins: string[]) {
      this.origins = origins
      window.localStorage?.setItem(STORAGE_KEY, origins.join(','))
    },
  },
})
