import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import HomeView from '../HomeView.vue'
import api from '@/plugins/axios'
import { useAuthStore } from '@/stores/authStore'
import type { ProgressEntry } from '@shared/types/progress.d.ts'

const next = { seasonNumber: 2, episodeNumber: 1, name: 'Traqués', airDate: '2009-03-08' }
const progress = (entry: Partial<ProgressEntry>) => ({
  tmdbId: 1396,
  title: 'Breaking Bad',
  posterPath: null,
  backdropPath: null,
  seasonNumber: 1,
  episodeNumber: 7,
  status: 'available',
  next,
  ...entry,
})

const mountHome = async (entries: object[]) => {
  vi.spyOn(api, 'get').mockImplementation(async (url) => {
    if (url === '/progress') return { data: entries }
    return {
      data: url === '/tmdb/movie/trending' ? [{ id: 1, title: 'Dune', poster_path: null }] : [],
    }
  })
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: HomeView },
      { path: '/:page(login|register)', component: HomeView },
      { path: '/:type/:id', name: 'MediaDetail', component: HomeView },
    ],
  })
  const wrapper = mount(HomeView, { global: { plugins: [router] } })
  await flushPromises()
  return wrapper
}

describe('HomeView', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    setActivePinia(createPinia())
    useAuthStore().user = { id: 1, email: 'test@example.com', nickname: null, isAdmin: false }
  })

  it('welcomes guests without any request', async () => {
    useAuthStore().user = null
    const wrapper = await mountHome([])
    const links = () => wrapper.findAll('a').map((link) => link.attributes('href'))
    expect(links()).toEqual(['/login'])
    useAuthStore().registrationOpen = true
    await wrapper.vm.$nextTick()
    expect(links()).toEqual(['/register', '/login'])
    expect(api.get).not.toHaveBeenCalled()
  })

  it('resumes the latest show with an episode to watch, then moves on', async () => {
    const wrapper = await mountHome([
      progress({ tmdbId: 7, title: 'Severance', status: 'waiting', next: null }),
      progress({}),
      progress({ tmdbId: 8, title: 'Chernobyl', status: 'finished', next: null }),
    ])
    expect(wrapper.get('h1').text()).toBe('Breaking Bad')
    expect(wrapper.text()).toContain('Saison 2, épisode 1\u00a0: Traqués')
    expect(wrapper.text()).toContain('Severance')
    expect(wrapper.text()).not.toContain('Chernobyl')

    const put = vi
      .spyOn(api, 'put')
      .mockResolvedValue({ data: progress({ status: 'finished', next: null }) })
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Épisode vu')!
      .trigger('click')
    await flushPromises()

    expect(put).toHaveBeenCalledWith(
      '/progress/1396',
      expect.objectContaining({ seasonNumber: 2, episodeNumber: 1 }),
    )
    expect(wrapper.get('h1').text()).toBe('Dune')
  })

  it('slides between the shows to watch, and stays on the one just watched', async () => {
    const wrapper = await mountHome([
      progress({}),
      progress({ tmdbId: 7, title: 'Severance' }),
      progress({ tmdbId: 8, title: 'Chernobyl' }),
    ])
    const click = async (label: string) => {
      const button = wrapper
        .findAll('button')
        .find((button) => (button.attributes('aria-label') ?? button.text()) === label)!
      await button.trigger('click')
      await flushPromises()
    }
    expect(wrapper.get('h1').text()).toBe('Breaking Bad')

    await click('Série précédente')
    expect(wrapper.get('h1').text()).toBe('Chernobyl')
    window.document.body.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    )
    await flushPromises()
    expect(wrapper.get('h1').text()).toBe('Breaking Bad')
    await click('Severance')

    const put = vi
      .spyOn(api, 'put')
      .mockResolvedValue({ data: progress({ tmdbId: 7, title: 'Severance' }) })
    await click('Épisode vu')
    expect(put).toHaveBeenCalledWith('/progress/7', expect.anything())
    expect(wrapper.get('h1').text()).toBe('Severance')

    put.mockResolvedValue({
      data: progress({ tmdbId: 7, title: 'Severance', status: 'finished', next: null }),
    })
    await click('Épisode vu')
    expect(wrapper.get('h1').text()).toBe('Chernobyl')
  })

  it('has nothing to slide with a single show', async () => {
    const wrapper = await mountHome([progress({})])
    expect(wrapper.find('[aria-label="Série suivante"]').exists()).toBe(false)
  })
})
