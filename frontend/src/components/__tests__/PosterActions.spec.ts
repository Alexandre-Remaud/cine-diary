import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import PosterActions from '../PosterActions.vue'
import api from '@/plugins/axios'
import { useAuthStore } from '@/stores/authStore'
import { useDiaryStore } from '@/stores/diaryStore'
import { useProgressStore } from '@/stores/progressStore'
import { useUiStore } from '@/stores/uiStore'
import { useWatchlistStore } from '@/stores/watchlistStore'
import type { DiaryEntry } from '@shared/types/diary.d.ts'
import type { ProgressEntry } from '@shared/types/progress.d.ts'

const show = { mediaType: 'tv' as const, tmdbId: 1396, title: 'Breaking Bad', posterPath: null }
const watched = { ...show, seasonNumber: null, rating: null } as DiaryEntry

const mountActions = (entries: DiaryEntry[] = []) => {
  useDiaryStore().$patch({ entries, loaded: true })
  useWatchlistStore().$patch({ loaded: true })
  return mount(PosterActions, { props: show })
}

describe('PosterActions', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    setActivePinia(createPinia())
    useAuthStore().user = { id: 1, email: 'test@example.com', nickname: null, isAdmin: false }
  })

  it('shows nothing to guests, nor before the diary is known', async () => {
    const wrapper = mountActions()
    expect(wrapper.find('button').exists()).toBe(true)
    useDiaryStore().loaded = false
    await flushPromises()
    expect(wrapper.find('button').exists()).toBe(false)
    useDiaryStore().loaded = true
    useAuthStore().user = null
    await flushPromises()
    expect(wrapper.find('button').exists()).toBe(false)
  })

  it.each([
    [[watched], ['Vu'], false],
    [[{ ...watched, rating: 8 }], ['Vu, ma note\u00a0: 8/10'], false],
    [[{ ...watched, seasonNumber: 1 }], ['Vu\u00a0: 1 saison'], true],
    [
      [
        { ...watched, seasonNumber: 1 },
        { ...watched, seasonNumber: 2 },
      ],
      ['Vu\u00a0: 2 saisons'],
      true,
    ],
    [[{ ...watched, tmdbId: 1 }], [], true],
  ])('sums up the diary', (entries, badges, hasButtons) => {
    const wrapper = mountActions(entries)
    expect(wrapper.findAll('p').map((badge) => badge.text())).toEqual(badges)
    expect(wrapper.find('button').exists()).toBe(hasButtons)
  })

  it.each([
    ['available', 'En cours'],
    ['finished', 'Vu'],
  ] as const)('tells a show followed by episode (%s)', (status, badge) => {
    useProgressStore().entries = [{ tmdbId: 1396, status } as ProgressEntry]
    expect(mountActions().get('p').text()).toBe(badge)
  })

  it('lists the title, then marks it as watched, which takes it out of the list', async () => {
    const put = vi.spyOn(api, 'put').mockResolvedValueOnce({ data: show })
    const wrapper = mountActions()
    const body = { title: 'Breaking Bad', posterPath: null }

    await wrapper.get('[title="À voir plus tard"]').trigger('click')
    await flushPromises()
    expect(put).toHaveBeenLastCalledWith('/watchlist/tv/1396', body)
    expect(wrapper.get('p').text()).toBe('À voir')

    put.mockResolvedValueOnce({ data: watched })
    await wrapper.get('[title="Marquer comme vu"]').trigger('click')
    await flushPromises()
    expect(put).toHaveBeenLastCalledWith('/diary/tv/1396', body)
    expect(wrapper.get('p').text()).toBe('Vu')
    expect(useWatchlistStore().entries).toEqual([])
  })

  it('puts everything back when marking as watched is undone', async () => {
    const put = vi.spyOn(api, 'put').mockResolvedValue({ data: { ...show, seasonNumber: null } })
    const del = vi.spyOn(api, 'delete').mockResolvedValue({})
    const progress = { ...show, seasonNumber: 2, episodeNumber: 3, status: 'available' }
    useProgressStore().entries = [progress as unknown as ProgressEntry]
    useWatchlistStore().entries = [{ ...show, addedAt: '' }]
    const wrapper = mountActions()
    await wrapper.get('[title="Marquer comme vu"]').trigger('click')
    await flushPromises()
    expect(useProgressStore().entries).toEqual([])

    put.mockImplementation(async (url) => ({ data: url.startsWith('/progress') ? progress : show }))
    await useUiStore().toasts[0]!.action!.run()
    expect(del).toHaveBeenCalledWith('/diary/tv/1396')
    expect(put).toHaveBeenCalledWith('/progress/1396', {
      title: 'Breaking Bad',
      posterPath: null,
      seasonNumber: 2,
      episodeNumber: 3,
    })
    expect(useDiaryStore().entries).toEqual([])
    expect(useProgressStore().entries).toEqual([progress])
    expect(useWatchlistStore().entries).toEqual([show])
  })

  it('is not undone by a slower load started before the change', async () => {
    let answer: (res: { data: DiaryEntry[] }) => void = () => {}
    vi.spyOn(api, 'get').mockReturnValue(new Promise((resolve) => (answer = resolve)))
    vi.spyOn(api, 'put').mockResolvedValue({ data: watched })
    const wrapper = mountActions()
    useDiaryStore().userId = 1
    const loading = useDiaryStore().load()
    await wrapper.get('[title="Marquer comme vu"]').trigger('click')
    await flushPromises()
    answer({ data: [] })
    await loading
    expect(wrapper.get('p').text()).toBe('Vu')
  })
})
