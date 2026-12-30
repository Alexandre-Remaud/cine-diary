import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import SearchView from '../SearchView.vue'
import api from '@/plugins/axios'

const movie = (id: number, title: string) => ({
  id,
  title,
  release_date: '1979-05-25',
  poster_path: null,
})
const show = (id: number, name: string) => ({
  id,
  name,
  first_air_date: '2025-08-12',
  poster_path: null,
})
const answer = (results: object[], page = 1, totalPages = 1) => ({
  data: { results, page, totalPages },
})

const mountView = async (path: string) => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/recherche', name: 'Search', component: SearchView },
      { path: '/:type/:id', name: 'MediaDetail', component: { template: '<p />' } },
    ],
  })
  await router.push(path)
  const wrapper = mount(SearchView, { global: { plugins: [router] } })
  await flushPromises()
  return { router, wrapper }
}

describe('SearchView', () => {
  const get = vi.spyOn(api, 'get')

  beforeEach(() => {
    vi.useFakeTimers()
    get.mockReset()
    setActivePinia(createPinia())
  })

  afterEach(() => vi.useRealTimers())

  it('searches once the user stops typing, and keeps the search in the URL', async () => {
    get.mockResolvedValue(answer([movie(348, 'Alien'), show(157239, 'Alien: Earth')]))
    const { router, wrapper } = await mountView('/recherche')
    expect(get).not.toHaveBeenCalled()

    const input = wrapper.get('input[type=search]')
    await input.setValue('ali')
    await input.setValue('alien ')
    await vi.advanceTimersByTimeAsync(300)
    await flushPromises()

    expect(get).toHaveBeenCalledTimes(1)
    expect(get).toHaveBeenCalledWith('/tmdb/search', {
      params: { query: 'alien', type: 'all', page: 1 },
    })
    expect(router.currentRoute.value.fullPath).toBe('/recherche?q=alien')
    expect(wrapper.findAll('li a').map((link) => link.attributes('href'))).toEqual([
      '/movie/348',
      '/tv/157239',
    ])
  })

  it('reads the search from the URL and can narrow it to the shows', async () => {
    get.mockResolvedValue(answer([]))
    const { router, wrapper } = await mountView('/recherche?q=alien')
    expect(wrapper.text()).toContain('Aucun résultat pour «\u00a0alien\u00a0»')

    await wrapper.get('input[value=tv]').setValue()
    await flushPromises()

    expect(router.currentRoute.value.query).toEqual({ q: 'alien', type: 'tv' })
    expect(get.mock.lastCall?.[1]).toEqual({ params: { query: 'alien', type: 'tv', page: 1 } })
  })

  it('adds the next page, without the titles already listed', async () => {
    get.mockResolvedValueOnce(answer([movie(1, 'Alien'), movie(2, 'Aliens')], 1, 2))
    get.mockResolvedValueOnce(answer([movie(2, 'Aliens'), movie(3, 'Alien 3')], 2, 2))
    const { wrapper } = await mountView('/recherche?q=alien')

    await wrapper.findAll('button').at(-1)!.trigger('click')
    await flushPromises()

    expect(wrapper.findAll('li a')).toHaveLength(3)
    expect(wrapper.text()).not.toContain('Voir plus')
  })

  it('ignores the answer to an outdated search', async () => {
    let answerFirst!: (value: object) => void
    get.mockReturnValueOnce(new Promise((resolve) => (answerFirst = resolve)))
    get.mockResolvedValueOnce(answer([movie(2, 'Dune')]))
    const { router, wrapper } = await mountView('/recherche?q=alien')

    await router.push('/recherche?q=dune')
    await flushPromises()
    answerFirst(answer([movie(1, 'Alien')]))
    await flushPromises()

    expect(wrapper.get<HTMLInputElement>('input[type=search]').element.value).toBe('dune')
    expect(wrapper.findAll('li a').map((link) => link.attributes('href'))).toEqual(['/movie/2'])
  })

  it('offers to retry after a failure', async () => {
    get.mockRejectedValueOnce(new Error('network'))
    get.mockResolvedValueOnce(answer([movie(1, 'Alien')]))
    const { wrapper } = await mountView('/recherche?q=alien')
    expect(wrapper.get('[role=alert]').text()).toContain('La recherche a échoué')

    await wrapper.findAll('button').at(-1)!.trigger('click')
    await flushPromises()
    expect(wrapper.findAll('li a')).toHaveLength(1)
  })
})
