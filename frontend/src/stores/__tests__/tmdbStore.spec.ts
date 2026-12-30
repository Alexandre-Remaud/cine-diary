import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import api from '@/plugins/axios'
import { useOriginStore } from '../originStore'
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

  it('shows a title already seen again at once, without a request', async () => {
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: [] })
    const store = useTmdbStore()
    get.mockResolvedValueOnce({ data: { id: 3 } })
    await store.loadMediaDetail(3, 'movie')
    get.mockClear()

    store.loadMediaDetail(3, 'movie')

    expect(store.currentMedia).toEqual({ id: 3 })
    expect(store.loadingDetail).toBe(false)
    expect(get).not.toHaveBeenCalled()
  })

  it('shows the title even when its recommendations fail, and asks for them again', async () => {
    const get = vi.spyOn(api, 'get').mockImplementation(async (url) => {
      if (url.endsWith('/recommendations')) throw new Error('TMDB is down')
      return { data: { id: 4 } }
    })
    const store = useTmdbStore()
    await store.loadMediaDetail(4, 'movie')

    expect(store.currentMedia).toEqual({ id: 4 })
    expect(store.error).toBeNull()

    get.mockClear()
    await store.loadMediaDetail(4, 'movie')
    expect(get).toHaveBeenCalledWith('/tmdb/movie/4/recommendations')
  })
})

describe('the rails', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('never mixes the titles of an origin into the home page', async () => {
    const answers: (() => void)[] = []
    vi.spyOn(api, 'get').mockImplementation(
      (url) =>
        new Promise((resolve) => {
          answers.push(() => resolve({ data: [{ id: url.includes('origin') ? 1 : 2 }] }))
        }),
    )
    useOriginStore().choose(['asia'])
    const store = useTmdbStore()

    const movies = store.loadMovieRails()
    const home = store.loadHomeRails()
    answers.reverse().forEach((answer) => answer())
    await Promise.all([movies, home])

    expect(store.rails.trendingMovies).toEqual([{ id: 2 }])
    expect(store.rails.nowPlayingMovies).toEqual([])
    expect(store.loading).toBe(false)
  })
})
