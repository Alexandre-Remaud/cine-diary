import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useOriginStore } from '../originStore'
import { COUNTRIES, ORIGIN_GROUPS } from '@/utils/origins'

describe('originStore', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('combines groups and countries', () => {
    const store = useOriginStore()
    store.choose([])
    store.toggle('anglophone')
    store.toggle('KR')
    store.toggle('FR')
    expect(store.param).toBe('AU,CA,FR,GB,IE,KR,NZ,US')

    store.toggle('KR')
    expect(store.origins).toEqual(['anglophone', 'FR'])
  })

  it('lets the last choice win between a group and one of its countries', () => {
    const store = useOriginStore()
    store.choose(['europe', 'asia'])

    store.toggle('FR')
    expect(store.origins).toEqual(['asia', 'FR'])

    store.toggle('europe')
    expect(store.origins).toEqual(['asia', 'europe'])
  })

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
