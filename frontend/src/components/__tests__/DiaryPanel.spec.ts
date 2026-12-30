import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import DiaryPanel from '../DiaryPanel.vue'
import api from '@/plugins/axios'
import { useAuthStore } from '@/stores/authStore'
import type { DiaryEntry } from '@shared/types/diary.d.ts'
import type { TmdbTvShow } from '@shared/types/tmdb.d.ts'

const media = { id: 1396, name: 'Breaking Bad', poster_path: '/abc.jpg' } as TmdbTvShow

const entry: DiaryEntry = {
  mediaType: 'tv',
  tmdbId: 1396,
  title: 'Breaking Bad',
  posterPath: '/abc.jpg',
  watchedAt: '2026-12-30T12:00:00.000Z',
  rating: null,
  comment: null,
}

const mountPanel = () => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:path(.*)*', component: { template: '<p />' } }],
  })
  return mount(DiaryPanel, { props: { media }, global: { plugins: [router] } })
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
    useAuthStore().token = 'token'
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

  it('removes the entry only once confirmed', async () => {
    useAuthStore().token = 'token'
    vi.spyOn(api, 'put').mockResolvedValue({ data: entry })
    const del = vi.spyOn(api, 'delete').mockResolvedValue({})
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    const wrapper = mountPanel()
    await wrapper.get('button').trigger('click')
    await flushPromises()

    const removeButton = wrapper.findAll('button').find((b) => b.text() === 'Retirer du journal')!
    await removeButton.trigger('click')
    expect(del).not.toHaveBeenCalled()

    confirm.mockReturnValue(true)
    await removeButton.trigger('click')
    await flushPromises()
    expect(del).toHaveBeenCalledWith('/diary/tv/1396')
    expect(wrapper.text()).toContain('Marquer comme vu')
  })
})
