import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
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

  it('asks guests to log in', () => {
    expect(mountPanel().text()).toContain('Se connecter')
  })

  it('marks a show as watched in one click, then saves the rating and the comment', async () => {
    useAuthStore().user = { id: 1, email: 'test@example.com', nickname: null }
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
    expect(wrapper.get('textarea').element.value).toBe('Superbe')
  })

  it('keeps a season apart from its show', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: [] })
    useAuthStore().user = { id: 1, email: 'test@example.com', nickname: null }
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
    useAuthStore().user = { id: 1, email: 'test@example.com', nickname: null }
    useDiaryStore().entries = [entry]
    const post = vi
      .spyOn(api, 'post')
      .mockResolvedValue({ data: { ...entry, lastWatchedAt: '2027-02-03T12:00:00.000Z' } })
    vi.spyOn(useConfirmStore(), 'ask').mockResolvedValue(true)
    const wrapper = mountPanel()

    await wrapper.get('textarea').setValue('Encore mieux')
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Je l’ai revu')!
      .trigger('click')
    await flushPromises()

    expect(post).toHaveBeenCalledWith('/diary/tv/1396/rewatch')
    expect(wrapper.text()).toContain('Revu le 3 février 2027')
    expect(wrapper.text()).toContain('Premier visionnage le 30 décembre 2026')
    expect(wrapper.get('textarea').element.value).toBe('Encore mieux')
  })

  it('removes the entry only once confirmed', async () => {
    useAuthStore().user = { id: 1, email: 'test@example.com', nickname: null }
    vi.spyOn(api, 'put').mockResolvedValue({ data: entry })
    const del = vi.spyOn(api, 'delete').mockResolvedValue({})
    const confirm = vi.spyOn(useConfirmStore(), 'ask').mockResolvedValue(false)
    const wrapper = mountPanel()
    await wrapper.get('button').trigger('click')
    await flushPromises()

    const removeButton = wrapper.findAll('button').find((b) => b.text() === 'Retirer du journal')!
    await removeButton.trigger('click')
    await flushPromises()
    expect(confirm.mock.lastCall?.[0].message).toContain('« Breaking Bad »')
    expect(del).not.toHaveBeenCalled()

    confirm.mockResolvedValue(true)
    await removeButton.trigger('click')
    await flushPromises()
    expect(del).toHaveBeenCalledWith('/diary/tv/1396')
    expect(wrapper.text()).toContain('Marquer comme vu')
  })

  it('warns before leaving only while a rating is not saved', async () => {
    useAuthStore().user = { id: 1, email: 'test@example.com', nickname: null }
    useDiaryStore().entries = [entry]
    const confirm = vi.spyOn(useConfirmStore(), 'ask').mockResolvedValue(false)
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/:path(.*)*', component: { template: '<p />' } }],
    })
    const wrapper = mount(DiaryPanel, { props: { media }, global: { plugins: [router] } })
    await router.push('/tv/1396')
    expect(confirm).not.toHaveBeenCalled()

    await wrapper.get('input[type=radio][value="9"]').setValue()
    await router.push('/journal')
    expect(router.currentRoute.value.path).toBe('/tv/1396')

    confirm.mockResolvedValue(true)
    await router.push('/journal')
    expect(router.currentRoute.value.path).toBe('/journal')
    wrapper.unmount()
  })
})
