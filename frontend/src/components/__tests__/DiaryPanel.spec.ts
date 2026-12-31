import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import DiaryPanel from '../DiaryPanel.vue'
import api from '@/plugins/axios'
import { useAuthStore } from '@/stores/authStore'
import { useConfirmStore } from '@/stores/confirmStore'
import { useDiaryStore } from '@/stores/diaryStore'
import type { DiaryEntry } from '@shared/types/diary.d.ts'
import type { TmdbTvSeason, TmdbTvShow } from '@shared/types/tmdb.d.ts'

const media = { id: 1396, name: 'Breaking Bad', poster_path: '/abc.jpg' } as TmdbTvShow

const entry: DiaryEntry = {
  mediaType: 'tv',
  tmdbId: 1396,
  seasonNumber: null,
  title: 'Breaking Bad',
  posterPath: '/abc.jpg',
  firstWatchedAt: '2026-12-30T12:00:00.000Z',
  lastWatchedAt: '2026-12-30T12:00:00.000Z',
  rating: null,
  comment: null,
}

const season = { season_number: 2, poster_path: '/s2.jpg' } as TmdbTvSeason

const clickButton = async (wrapper: VueWrapper, label: string) => {
  await wrapper
    .findAll('button')
    .find((b) => b.text() === label)!
    .trigger('click')
  await flushPromises()
}

const mountPanel = (props: { season?: TmdbTvSeason } = {}) => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:path(.*)*', component: { template: '<p />' } }],
  })
  return mount(DiaryPanel, { props: { media, ...props }, global: { plugins: [router] } })
}

describe('DiaryPanel', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    setActivePinia(createPinia())
  })

  it('marks a show as watched in one click, then saves the rating and the comment', async () => {
    useAuthStore().user = { id: 1, email: 'test@example.com', nickname: null, isAdmin: false }
    const put = vi.spyOn(api, 'put').mockResolvedValueOnce({ data: entry })
    const wrapper = mountPanel()

    await wrapper.get('button').trigger('click')
    await flushPromises()

    expect(put).toHaveBeenLastCalledWith('/diary/tv/1396', {
      title: 'Breaking Bad',
      posterPath: '/abc.jpg',
      rating: null,
      comment: '',
    })
    expect(wrapper.text()).toContain('Vu le 30 décembre 2026')

    put.mockResolvedValueOnce({ data: { ...entry, rating: 9, comment: 'Superbe' } })
    await wrapper.get('input[type=radio][value="9"]').setValue()
    await wrapper.get('textarea').setValue('Superbe')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(put.mock.lastCall?.[1]).toMatchObject({ rating: 9, comment: 'Superbe' })
    // Closed once saved, and opened again with what was saved
    expect(wrapper.find('form').exists()).toBe(false)
    expect(wrapper.text()).toContain('9 / 10')
    expect(wrapper.text()).toContain('Superbe')
    await clickButton(wrapper, 'Modifier')
    expect(wrapper.get('textarea').element.value).toBe('Superbe')
  })

  it('removes the rating when it is clicked again', async () => {
    useAuthStore().user = { id: 1, email: 'test@example.com', nickname: null, isAdmin: false }
    useDiaryStore().entries = [{ ...entry, rating: 8 }]
    const put = vi.spyOn(api, 'put').mockResolvedValue({ data: entry })
    const wrapper = mountPanel()
    await clickButton(wrapper, 'Modifier')

    await wrapper.get('input[type=radio][value="8"]').trigger('click')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(put.mock.lastCall?.[1]).toMatchObject({ rating: null })
    expect(wrapper.text()).not.toContain('/ 10')
  })

  it('stays open when the changes could not be saved, and drops them on demand', async () => {
    useAuthStore().user = { id: 1, email: 'test@example.com', nickname: null, isAdmin: false }
    useDiaryStore().entries = [{ ...entry, comment: 'Bien' }]
    vi.spyOn(api, 'put').mockRejectedValue(new Error())
    const wrapper = mountPanel()
    await clickButton(wrapper, 'Modifier')
    await wrapper.get('textarea').setValue('Superbe')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(wrapper.get('textarea').element.value).toBe('Superbe')

    await clickButton(wrapper, 'Annuler')
    expect(wrapper.find('form').exists()).toBe(false)
    await clickButton(wrapper, 'Modifier')
    expect(wrapper.get('textarea').element.value).toBe('Bien')
  })

  it('opens by itself for a title just added from elsewhere, once', async () => {
    useDiaryStore().entries = [entry]
    useDiaryStore().toRate = { mediaType: 'tv', tmdbId: 1396, seasonNumber: null }
    expect(mountPanel({ season }).find('form').exists()).toBe(false)
    expect(mountPanel().find('form').exists()).toBe(true)
    expect(mountPanel().find('form').exists()).toBe(false)
  })

  it('keeps a season apart from its show', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: [] })
    useAuthStore().user = { id: 1, email: 'test@example.com', nickname: null, isAdmin: false }
    useDiaryStore().entries = [entry]
    const put = vi.spyOn(api, 'put').mockResolvedValueOnce({ data: { ...entry, seasonNumber: 2 } })
    const wrapper = mountPanel({ season })

    expect(wrapper.text()).toContain('Marquer comme vue')
    await wrapper.get('button').trigger('click')
    await flushPromises()

    expect(put).toHaveBeenCalledWith(
      '/diary/tv/1396/season/2',
      expect.objectContaining({ title: 'Breaking Bad', posterPath: '/s2.jpg' }),
    )
    expect(useDiaryStore().entries).toHaveLength(2)
  })

  it('moves the last viewing on a rewatch without losing the unsaved comment', async () => {
    useAuthStore().user = { id: 1, email: 'test@example.com', nickname: null, isAdmin: false }
    useDiaryStore().entries = [entry]
    const post = vi
      .spyOn(api, 'post')
      .mockResolvedValue({ data: { ...entry, lastWatchedAt: '2027-02-03T12:00:00.000Z' } })
    vi.spyOn(useConfirmStore(), 'ask').mockResolvedValue(true)
    const wrapper = mountPanel()
    await clickButton(wrapper, 'Noter')

    await wrapper.get('textarea').setValue('Encore mieux')
    await clickButton(wrapper, 'Je l’ai revu')

    expect(post).toHaveBeenCalledWith('/diary/tv/1396/rewatch')
    expect(wrapper.text()).toContain('Revu le 3 février 2027')
    expect(wrapper.text()).toContain('Premier visionnage le 30 décembre 2026')
    expect(wrapper.get('textarea').element.value).toBe('Encore mieux')
  })

  it('removes the entry only once confirmed', async () => {
    useAuthStore().user = { id: 1, email: 'test@example.com', nickname: null, isAdmin: false }
    vi.spyOn(api, 'put').mockResolvedValue({ data: entry })
    const del = vi.spyOn(api, 'delete').mockResolvedValue({})
    const confirm = vi.spyOn(useConfirmStore(), 'ask').mockResolvedValue(false)
    const wrapper = mountPanel()
    await wrapper.get('button').trigger('click')
    await flushPromises()

    const removeButton = wrapper.findAll('button').find((b) => b.text() === 'Retirer du journal')!
    await removeButton.trigger('click')
    await flushPromises()
    expect(confirm.mock.lastCall?.[0].message).toContain('«\u00a0Breaking Bad\u00a0»')
    expect(del).not.toHaveBeenCalled()

    confirm.mockResolvedValue(true)
    await removeButton.trigger('click')
    await flushPromises()
    expect(del).toHaveBeenCalledWith('/diary/tv/1396')
    expect(wrapper.text()).toContain('Marquer comme vu')
  })

  it('warns before leaving only while a rating is not saved', async () => {
    useAuthStore().user = { id: 1, email: 'test@example.com', nickname: null, isAdmin: false }
    useDiaryStore().entries = [entry]
    const confirm = vi.spyOn(useConfirmStore(), 'ask').mockResolvedValue(false)
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/:path(.*)*', component: { template: '<p />' } }],
    })
    const wrapper = mount(DiaryPanel, { props: { media }, global: { plugins: [router] } })
    await router.push('/tv/1396')
    expect(confirm).not.toHaveBeenCalled()

    await clickButton(wrapper, 'Noter')
    await wrapper.get('input[type=radio][value="9"]').setValue()
    await router.push('/journal')
    expect(router.currentRoute.value.path).toBe('/tv/1396')

    confirm.mockResolvedValue(true)
    await router.push('/journal')
    expect(router.currentRoute.value.path).toBe('/journal')
    wrapper.unmount()
  })
})
