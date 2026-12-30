import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useOriginStore } from '../originStore'
import { COUNTRIES, ORIGIN_GROUPS } from '@/utils/origins'

describe('originStore', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('only sends what the API accepts', () => {
    const store = useOriginStore()
    for (const { value } of [...ORIGIN_GROUPS, ...COUNTRIES.map(({ code }) => ({ value: code }))]) {
      store.choose([value])
      expect(store.param).toMatch(/^[A-Z]{2}(,[A-Z]{2})*$/)
    }
    store.choose([...ORIGIN_GROUPS.map(({ value }) => value), ...COUNTRIES.map(({ code }) => code)])
    expect(store.param.length).toBeLessThanOrEqual(1000)
  })
})
