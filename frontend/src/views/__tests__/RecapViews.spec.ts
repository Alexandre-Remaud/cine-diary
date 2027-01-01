import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import type { OwnRecap } from '@shared/types/recap.d.ts'
import SharedRecapView from '../SharedRecapView.vue'
import YearRecapView from '../YearRecapView.vue'
import api from '@/plugins/axios'
import { useAuthStore } from '@/stores/authStore'
import { useConfirmStore } from '@/stores/confirmStore'

const recap: OwnRecap = {
  year: 2026,
  nickname: 'Alex',
  movies: 2,
  shows: 1,
  rewatched: 0,
  averageRating: 8.5,
  minutes: 330,
  unknownLengths: 1,
  months: [2, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  genres: [{ name: 'Kids', count: 2 }],
  bestMovies: [
    {
      mediaType: 'movie',
      tmdbId: 1,
      seasonNumber: null,
      title: 'Alien',
      posterPath: null,
      rating: 9,
    },
  ],
  bestShows: [
    { mediaType: 'tv', tmdbId: 2, seasonNumber: 3, title: 'Dark', posterPath: null, rating: 8 },
  ],
  shareToken: null,
}

const createTestRouter = () =>
  createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/bilan/:token', name: 'SharedRecap', component: { template: '<p />' } },
      { path: '/journal/bilan/:year', name: 'YearRecap', component: { template: '<p />' } },
      { path: '/:path(.*)*', component: { template: '<p />' } },
    ],
  })

const mockRecap = (answer: Partial<OwnRecap> = {}) =>
  vi
    .spyOn(api, 'get')
    .mockImplementation(async (url) => ({ data: url === '/diary' ? [] : { ...recap, ...answer } }))

const mountYear = async () => {
  const wrapper = mount(YearRecapView, {
    props: { year: 2026 },
    global: { plugins: [createTestRouter()] },
  })
  await flushPromises()
  const getButton = (text: string) =>
    wrapper.findAll('button').find((button) => button.text() === text)
  return { wrapper, getButton }
}

describe('recap of a year', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    setActivePinia(createPinia())
  })

  it('shows the figures, the genres and the best titles', async () => {
    mockRecap()
    const { wrapper } = await mountYear()
    expect(wrapper.get('dl').text()).toBe('Films2Série1Heures6Titre revu0Note moyenne8,5')
    expect(wrapper.text()).toContain('sans un titre de durée inconnue')
    expect(wrapper.text()).toContain('3 en 2026')
    expect(wrapper.text()).toContain('Jeunesse')
    expect(wrapper.text()).toContain('Alien')
    expect(wrapper.text()).toContain('Saison 3')
  })

  it('is only shared when asked, and until asked otherwise', async () => {
    mockRecap()
    const put = vi.spyOn(api, 'put').mockResolvedValue({ data: { shareToken: 'abc' } })
    const del = vi.spyOn(api, 'delete').mockResolvedValue({})
    const { wrapper, getButton } = await mountYear()
    expect(put).not.toHaveBeenCalled()
    expect(wrapper.text()).not.toContain('/bilan/abc')

    await getButton('Créer un lien')!.trigger('click')
    await flushPromises()
    expect(put).toHaveBeenCalledWith('/recap/2026/share')
    expect(wrapper.text()).toContain(`${location.origin}/bilan/abc`)

    await getButton('Ne plus partager')!.trigger('click')
    useConfirmStore().answer(false)
    await flushPromises()
    expect(del).not.toHaveBeenCalled()

    await getButton('Ne plus partager')!.trigger('click')
    useConfirmStore().answer(true)
    await flushPromises()
    expect(del).toHaveBeenCalledWith('/recap/2026/share')
    expect(wrapper.text()).not.toContain('/bilan/abc')
  })

  it('has nothing to share without any viewing', async () => {
    mockRecap({ months: Array(12).fill(0) })
    const { wrapper, getButton } = await mountYear()
    expect(wrapper.text()).toContain('Rien en 2026')
    expect(getButton('Créer un lien')).toBeUndefined()
  })
})

describe('shared recap', () => {
  const mountShared = async () => {
    const wrapper = mount(SharedRecapView, {
      props: { token: 'abc' },
      global: { plugins: [createTestRouter()] },
    })
    await flushPromises()
    return wrapper
  }

  beforeEach(() => {
    vi.restoreAllMocks()
    setActivePinia(createPinia())
  })

  it('names its author, and presents the app to guests only', async () => {
    const get = mockRecap()
    const wrapper = await mountShared()
    expect(get).toHaveBeenCalledWith('/recap/shared/abc', expect.anything())
    expect(wrapper.text()).toContain('Alex')
    expect(wrapper.text()).toContain('Découvrir Déjà vu')
    expect(wrapper.text()).not.toContain('Ne plus partager')

    useAuthStore().user = { id: 1, email: 'a@example.com', nickname: null, isAdmin: false }
    expect((await mountShared()).text()).not.toContain('Découvrir Déjà vu')
  })

  it('tells when it is no longer shared', async () => {
    vi.spyOn(api, 'get').mockRejectedValue({
      response: { status: 404, data: { message: 'Ce bilan n’est pas partagé' } },
    })
    expect((await mountShared()).get('[role="alert"]').text()).toBe('Ce bilan n’est pas partagé')
  })
})
