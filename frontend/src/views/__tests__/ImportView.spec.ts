import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import ImportView from '../ImportView.vue'
import api from '@/plugins/axios'
import { readExport } from '@/utils/import/files'
import { createTitle } from '@/utils/import/titles'

vi.mock('@/utils/import/files', () => ({ readExport: vi.fn() }))

const titles = Array.from({ length: 25 }, (_, i) => ({
  ...createTitle({ mediaType: 'movie', tmdbId: null, title: `Film ${i}`, year: 2000 }),
  viewings: [null],
}))
const toMatch = ({ title }: { title: string }) =>
  title === 'Film 3'
    ? null
    : {
        mediaType: 'movie',
        tmdbId: Number(title.slice(5)) + 1,
        title,
        posterPath: null,
        seasons: [],
      }

const mountView = async () => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:path(.*)*', component: { template: '<p />' } }],
  })
  await router.push('/importer')
  const wrapper = mount(ImportView, { global: { plugins: [router] } })
  const choose = async () => {
    const input = wrapper.get('input[type=file]')
    Object.defineProperty(input.element, 'files', { value: [new File([''], 'a.zip')] })
    await input.trigger('change')
    await flushPromises()
  }
  const click = async (text: string) => {
    await wrapper
      .findAll('button')
      .find((button) => button.text() === text)!
      .trigger('click')
    await flushPromises()
  }
  return { wrapper, choose, click }
}

describe('ImportView', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    setActivePinia(createPinia())
    vi.mocked(readExport).mockResolvedValue(titles)
    vi.spyOn(api, 'get').mockResolvedValue({ data: [] })
  })

  it('searches the titles by batches, then only adds them once asked', async () => {
    const post = vi.spyOn(api, 'post').mockImplementation(async (url, body) => ({
      data:
        url === '/import/match'
          ? (body as { titles: { title: string }[] }).titles.map(toMatch)
          : { progress: 0, diary: 23, watchlist: 0, kept: 1 },
    }))
    const { wrapper, choose, click } = await mountView()
    await choose()
    expect(post.mock.calls.map(([url]) => url)).toEqual(['/import/match', '/import/match'])
    expect(wrapper.get('dl').text()).toContain('Films vus24')
    expect(wrapper.get('details').text()).toContain('Film 3 (2000)Introuvable sur TMDB')

    await click('Tout ajouter')
    expect(post.mock.calls[2]![1]).toMatchObject({ progress: [], watchlist: [] })
    expect((post.mock.calls[2]![1] as { diary: object[] }).diary).toHaveLength(24)
    expect(wrapper.text()).toContain('23 titres dans votre journal')
    expect(wrapper.text()).toContain('Déjà là et laissé tel quel\u00a0: 1.')
  })

  it('goes on from where it stopped after an error', async () => {
    const post = vi
      .spyOn(api, 'post')
      .mockImplementationOnce(async () => ({ data: titles.slice(0, 20).map(toMatch) }))
      .mockRejectedValueOnce({ response: { status: 400, data: { message: 'Panne' } } })
      .mockImplementationOnce(async () => ({ data: titles.slice(20).map(toMatch) }))
    const { wrapper, choose, click } = await mountView()
    await choose()
    expect(wrapper.get('[role=alert]').text()).toBe('Panne')
    await click('Réessayer')
    expect(post.mock.calls[2]![1]).toEqual(post.mock.calls[1]![1])
    expect(wrapper.get('dl').text()).toContain('Films vus24')
  })

  it('explains that a file is not an export', async () => {
    vi.mocked(readExport).mockResolvedValue([])
    const { wrapper, choose } = await mountView()
    await choose()
    expect(wrapper.get('[role=alert]').text()).toContain('Aucun film ni aucune série')
    expect(wrapper.find('input[type=file]').exists()).toBe(true)
  })
})
