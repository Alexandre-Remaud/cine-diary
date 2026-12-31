import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import WatchlistButton from '../WatchlistButton.vue'
import api from '@/plugins/axios'
import { useAuthStore } from '@/stores/authStore'
import { useDiaryStore } from '@/stores/diaryStore'
import type { TmdbMovie } from '@shared/types/tmdb.d.ts'

const media = { id: 550, title: 'Fight Club', poster_path: '/abc.jpg' } as TmdbMovie
const target = { mediaType: 'movie', tmdbId: 550, title: 'Fight Club', posterPath: '/abc.jpg' }
const listed = { ...target, addedAt: '2026-12-30T12:00:00.000Z' }

const mountButton = async () => {
  const wrapper = mount(WatchlistButton, { props: { media } })
  await flushPromises()
  return wrapper
}

describe('WatchlistButton', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    setActivePinia(createPinia())
    useAuthStore().user = { id: 1, email: 'test@example.com', nickname: null, isAdmin: false }
  })

  it('is hidden from guests', async () => {
    useAuthStore().user = null
    expect((await mountButton()).find('button').exists()).toBe(false)
  })

  it('adds the title, then removes it', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: [] })
    const put = vi.spyOn(api, 'put').mockResolvedValue({ data: listed })
    const del = vi.spyOn(api, 'delete').mockResolvedValue({})
    const wrapper = await mountButton()

    await wrapper.get('button').trigger('click')
    await flushPromises()
    expect(put).toHaveBeenCalledWith('/watchlist/movie/550', {
      title: 'Fight Club',
      posterPath: '/abc.jpg',
    })
    expect(wrapper.get('button').attributes('aria-pressed')).toBe('true')

    await wrapper.get('button').trigger('click')
    await flushPromises()
    expect(del).toHaveBeenCalledWith('/watchlist/movie/550')
    expect(wrapper.text()).toBe('À voir plus tard')
  })

  it('leaves once the title is watched, which also takes it out of the list', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: [listed] })
    vi.spyOn(api, 'put').mockResolvedValue({ data: { ...target, seasonNumber: null } })
    vi.spyOn(api, 'delete').mockResolvedValue({})
    const wrapper = await mountButton()
    expect(wrapper.text()).toBe('Dans ma liste à voir')

    const diaryStore = useDiaryStore()
    await diaryStore.save({
      mediaType: 'movie',
      tmdbId: 550,
      seasonNumber: null,
      title: 'Fight Club',
      posterPath: '/abc.jpg',
      rating: null,
      comment: null,
    })
    await flushPromises()
    expect(wrapper.find('button').exists()).toBe(false)

    await diaryStore.remove({ mediaType: 'movie', tmdbId: 550, seasonNumber: null })
    await flushPromises()
    expect(wrapper.text()).toBe('À voir plus tard')
  })
})
