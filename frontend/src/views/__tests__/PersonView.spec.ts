import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import PersonView from '../PersonView.vue'
import api from '@/plugins/axios'
import { useDiaryStore } from '@/stores/diaryStore'
import { useProgressStore } from '@/stores/progressStore'
import type { DiaryEntry } from '@shared/types/diary.d.ts'

const person = {
  name: 'Bryan Cranston',
  biography: '',
  birthday: '1956-03-07',
  deathday: null,
  placeOfBirth: null,
  profilePath: null,
  movies: [{ id: 1, title: 'Drive', release_date: '2011-09-15', poster_path: null }],
  shows: [{ id: 1396, name: 'Breaking Bad', first_air_date: '2008-01-20', poster_path: null }],
}

const mountView = async (id: number) => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/personne/:id', name: 'Person', component: PersonView },
      { path: '/:type/:id', name: 'MediaDetail', component: { template: '<p />' } },
    ],
  })
  await router.push(`/personne/${id}`)
  const wrapper = mount(PersonView, { props: { id }, global: { plugins: [router] } })
  await flushPromises()
  return { router, wrapper }
}

describe('PersonView', () => {
  const get = vi.spyOn(api, 'get')

  beforeEach(() => {
    setActivePinia(createPinia())
    get.mockReset()
    get.mockResolvedValue({ data: person })
  })

  it('shows the movies first, and each title leads to its page', async () => {
    const { wrapper } = await mountView(17419)

    expect(wrapper.find('h1').text()).toBe('Bryan Cranston')
    expect(wrapper.find('a[href="/movie/1"]').exists()).toBe(true)
    expect(wrapper.find('a[href="/tv/1396"]').exists()).toBe(false)
  })

  it('switches to the shows, and keeps the choice in the URL', async () => {
    const { router, wrapper } = await mountView(2)

    await wrapper.findAll('button[aria-pressed]')[1].trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.query.type).toBe('tv')
    expect(wrapper.find('a[href="/tv/1396"]').exists()).toBe(true)
  })

  it('does not ask again for a person already seen', async () => {
    await mountView(99)
    await mountView(99)

    expect(get).toHaveBeenCalledTimes(1)
  })

  it('filters what has been seen, and keeps the titles to come apart', async () => {
    const movie = (id: number, release_date: string) => ({
      id,
      title: `Movie ${id}`,
      release_date,
      poster_path: null,
      vote_count: release_date ? 10 : 0,
    })
    const movies = [
      movie(3, '2999-01-01'),
      movie(1, '2011-09-15'),
      movie(2, '2000-01-01'),
      movie(4, ''),
    ]
    get.mockResolvedValue({ data: { ...person, movies } })
    const diary = useDiaryStore()
    diary.entries = [{ mediaType: 'movie', tmdbId: 1, seasonNumber: null } as DiaryEntry]
    diary.loaded = true
    useProgressStore().loaded = true
    const { router, wrapper } = await mountView(123)
    const links = () => wrapper.findAll('a[href^="/movie/"]').map((a) => a.attributes('href'))

    expect(wrapper.find('section h3').text()).toBe('À venir')
    expect(links()).toEqual(['/movie/4', '/movie/3', '/movie/1', '/movie/2'])

    await router.replace({ query: { vu: 'seen' } })
    expect(links()).toEqual(['/movie/1'])

    await router.replace({ query: { vu: 'unseen' } })
    expect(links()).toEqual(['/movie/2'])
  })
})
