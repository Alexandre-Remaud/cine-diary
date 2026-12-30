import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useOriginStore } from '../originStore'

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
})
