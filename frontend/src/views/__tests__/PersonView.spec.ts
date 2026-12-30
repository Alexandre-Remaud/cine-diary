import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import PersonView from '../PersonView.vue'
import api from '@/plugins/axios'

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
    await mountView(3)
    await mountView(3)

    expect(get).toHaveBeenCalledTimes(1)
  })
})
