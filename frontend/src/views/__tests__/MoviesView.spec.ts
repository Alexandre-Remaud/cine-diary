import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import MoviesView from '../MoviesView.vue'
import api from '@/plugins/axios'

const movie = (id: number, title: string) => ({
  id,
  title,
  release_date: '1997-11-18',
  poster_path: null,
})
const answer = (results: object[], page = 1, totalPages = 1) => ({
  data: { results, page, totalPages },
})

const mountView = async (path: string) => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/movies', name: 'Movies', component: MoviesView },
      { path: '/:type/:id', name: 'MediaDetail', component: { template: '<p />' } },
    ],
  })
  await router.push(path)
  const wrapper = mount(MoviesView, { global: { plugins: [router] } })
  await flushPromises()
  return { router, wrapper }
}

describe('MoviesView', () => {
  const get = vi.spyOn(api, 'get')

  beforeEach(() => {
    get.mockReset()
    setActivePinia(createPinia())
  })

  it('lists the genre of the URL page after page, without loading the rails', async () => {
    get.mockResolvedValueOnce(answer([movie(597, 'Titanic')], 1, 2))
    const { wrapper } = await mountView('/movies?genre=10749')

    expect(get).toHaveBeenCalledExactlyOnceWith('/tmdb/discover/movie', {
      params: { genre: 10749, sort: 'popular', page: 1 },
    })
    expect(wrapper.find('h2').text()).toBe('Romance')

    get.mockResolvedValueOnce(answer([movie(508, 'Love Actually')], 2, 2))
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Voir plus')!
      .trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('Titanic')
    expect(wrapper.text()).toContain('Love Actually')
    expect(wrapper.text()).not.toContain('Voir plus')
  })

  it('changes the sort from the page', async () => {
    get.mockResolvedValue(answer([movie(597, 'Titanic')]))
    const { router, wrapper } = await mountView('/movies?genre=10749')

    await wrapper
      .findAll('a')
      .find((link) => link.text() === 'Les mieux notés')!
      .trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.query).toEqual({ genre: '10749', tri: 'notes' })
    expect(get).toHaveBeenLastCalledWith('/tmdb/discover/movie', {
      params: { genre: 10749, sort: 'top', page: 1 },
    })
  })

  it('shows the rails for an unknown genre', async () => {
    get.mockResolvedValue({ data: [] })
    const { wrapper } = await mountView('/movies?genre=1')

    expect(wrapper.find('h2').text()).not.toBe('Romance')
    expect(wrapper.find('[aria-expanded]').text()).toContain('Tous les genres')
    expect(get).toHaveBeenCalledWith('/tmdb/movie/trending')
  })

  it('changes the genre from the list, which then closes, and keeps the sort', async () => {
    get.mockResolvedValue(answer([movie(597, 'Titanic')]))
    const { router, wrapper } = await mountView('/movies?genre=10749&tri=notes')
    const button = wrapper.find('[aria-expanded]')

    await button.trigger('click')
    expect(button.attributes('aria-expanded')).toBe('true')
    expect(wrapper.find('#genres [aria-current]').text()).toBe('Romance')

    await wrapper
      .findAll('#genres a')
      .find((link) => link.text() === 'Western')!
      .trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.query).toEqual({ genre: '37', tri: 'notes' })
    expect(wrapper.find('h2').text()).toBe('Western')
    expect(button.attributes('aria-expanded')).toBe('false')
  })
})
