import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import api from '@/plugins/axios'
import { useTmdbStore } from '../tmdbStore'

describe('loadMediaDetail', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('ignores the slower answer of a page already left', async () => {
    const answers: Record<string, () => void> = {}
    vi.spyOn(api, 'get').mockImplementation(
      (url) =>
        new Promise((resolve) => {
          const id = Number(url.split('/')[3])
          const data = url.endsWith('/recommendations') ? [{ id: id * 10 }] : { id }
          answers[url] = () => resolve({ data })
        }),
    )
    const store = useTmdbStore()

    const left = store.loadMediaDetail(1, 'movie')
    const current = store.loadMediaDetail(2, 'movie')
    answers['/tmdb/movie/2']()
    answers['/tmdb/movie/2/recommendations']()
    await current
    answers['/tmdb/movie/1']()
    answers['/tmdb/movie/1/recommendations']()
    await left

    expect(store.currentMedia).toEqual({ id: 2 })
    expect(store.rails.recommendations).toEqual([{ id: 20 }])
    expect(store.loadingDetail).toBe(false)
  })
})
