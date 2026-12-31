import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import SeasonItem from '../SeasonItem.vue'
import api from '@/plugins/axios'
import { useAuthStore } from '@/stores/authStore'
import { useConfirmStore } from '@/stores/confirmStore'
import { useDiaryStore } from '@/stores/diaryStore'
import { useProgressStore } from '@/stores/progressStore'
import type { DiaryEntry } from '@shared/types/diary.d.ts'
import type { ProgressEntry } from '@shared/types/progress.d.ts'
import type { TmdbTvSeason, TmdbTvShow } from '@shared/types/tmdb.d.ts'

const season = (season_number: number) =>
  ({ season_number, episode_count: 3, poster_path: null }) as TmdbTvSeason
const show = {
  id: 1396,
  name: 'Breaking Bad',
  poster_path: '/bb.jpg',
  seasons: [season(0), season(1), season(2)],
} as TmdbTvShow
const episodes = [
  { id: 1, episode_number: 1, name: 'Un', air_date: '2008-01-20' },
  { id: 2, episode_number: 2, name: 'Deux', air_date: '2008-01-27' },
  { id: 3, episode_number: 3, name: 'Trois', air_date: '2999-01-01' },
]

const page = { template: '<div />' }
const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: '/:type/:id', name: 'MediaDetail', component: page }],
})

const mountSeason = async (
  seasonNumber: number,
  progress?: Pick<ProgressEntry, 'seasonNumber' | 'episodeNumber'>,
) => {
  const entries = progress ? [{ tmdbId: 1396, ...progress } as ProgressEntry] : []
  useProgressStore().$patch({ loaded: true, entries })
  const wrapper = mount(SeasonItem, {
    props: { show, season: season(seasonNumber) },
    global: { plugins: [router], stubs: { DiaryPanel: true } },
  })
  await wrapper.get('button').trigger('click')
  await flushPromises()
  const marks = () =>
    wrapper.findAll('button[aria-pressed]').map((button) => button.attributes('aria-pressed'))
  const toggle = async (episode: number) => {
    await wrapper.get(`[aria-label="Épisode ${episode} vu"]`).trigger('click')
    await flushPromises()
  }
  return { wrapper, marks, toggle }
}

describe('progress in a season', () => {
  const put = vi.spyOn(api, 'put')
  const del = vi.spyOn(api, 'delete')

  beforeEach(() => {
    setActivePinia(createPinia())
    useAuthStore().user = { id: 1, email: 'test@example.com', nickname: null, isAdmin: false }
    vi.spyOn(api, 'get').mockResolvedValue({ data: { episodes } })
    put.mockReset().mockImplementation(async (_, body) => ({
      data: { tmdbId: 1396, ...(body as object) },
    }))
    del.mockReset().mockResolvedValue({})
  })

  it('marks every episode up to the one chosen, among those already out', async () => {
    const { wrapper, marks, toggle } = await mountSeason(1)
    expect(marks()).toEqual(['false', 'false'])
    await toggle(2)

    expect(put).toHaveBeenCalledWith('/progress/1396', {
      title: 'Breaking Bad',
      posterPath: '/bb.jpg',
      seasonNumber: 1,
      episodeNumber: 2,
    })
    expect(marks()).toEqual(['true', 'true'])
    expect(wrapper.text()).toContain('Vus jusqu’au 2')
  })

  it('goes back to the episode before, then to the previous season', async () => {
    const { marks, toggle } = await mountSeason(2, { seasonNumber: 2, episodeNumber: 2 })
    await toggle(2)
    expect(marks()).toEqual(['true', 'false'])
    await toggle(1)
    expect(put.mock.lastCall?.[1]).toMatchObject({ seasonNumber: 1, episodeNumber: null })
    expect(marks()).toEqual(['false', 'false'])
  })

  it('leaves the shows in progress without any episode watched', async () => {
    const { marks, toggle } = await mountSeason(1, { seasonNumber: 1, episodeNumber: 1 })
    await toggle(1)
    expect(del).toHaveBeenCalledWith('/progress/1396')
    expect(marks()).toEqual(['false', 'false'])
  })

  it('asks before going back to an older season', async () => {
    const confirm = vi.spyOn(useConfirmStore(), 'ask').mockResolvedValue(false)
    const { wrapper, toggle } = await mountSeason(1, { seasonNumber: 2, episodeNumber: 1 })
    expect(wrapper.text()).toContain('Tous vus')
    await toggle(2)
    expect(confirm).toHaveBeenCalled()
    expect(put).not.toHaveBeenCalled()
  })

  const addToDiary = (entry: Partial<DiaryEntry> = {}) =>
    useDiaryStore().$patch({
      loaded: true,
      entries: [
        { mediaType: 'tv', tmdbId: 1396, seasonNumber: null, lastWatchedAt: null, ...entry },
      ] as DiaryEntry[],
    })

  it('sees the episodes of a show in the diary as watched, except the ones out since', async () => {
    addToDiary()
    expect((await mountSeason(1)).marks()).toEqual(['true', 'true'])
    addToDiary({ lastWatchedAt: '2008-01-21T12:00:00.000Z' })
    expect((await mountSeason(1)).marks()).toEqual(['true', 'false'])
    addToDiary({ seasonNumber: 1 })
    expect((await mountSeason(1)).marks()).toEqual(['true', 'true'])
    expect((await mountSeason(2)).marks()).toEqual(['false', 'false'])
  })

  it('starts a show of the diary again only once confirmed', async () => {
    addToDiary()
    const confirm = vi.spyOn(useConfirmStore(), 'ask').mockResolvedValue(false)
    const { marks, toggle } = await mountSeason(1)
    await toggle(1)
    expect(put).not.toHaveBeenCalled()

    confirm.mockResolvedValue(true)
    await toggle(1)
    expect(put.mock.lastCall?.[1]).toMatchObject({ seasonNumber: 1, episodeNumber: 0 })
    expect(marks()).toEqual(['false', 'false'])
  })

  it.each([
    ['the season', { status: 'available', next: { seasonNumber: 2 } }, '/diary/tv/1396/season/1'],
    ['the show at its end', { status: 'finished', next: null }, '/diary/tv/1396'],
  ])('offers to add %s to the diary after the last episode', async (_, answer, url) => {
    useDiaryStore().loaded = true
    vi.spyOn(useConfirmStore(), 'ask').mockResolvedValue(true)
    const saved = { tmdbId: 1396, mediaType: 'tv', ...answer }
    put.mockImplementation(async (_, body) => ({ data: { ...saved, ...(body as object) } }))
    const { toggle } = await mountSeason(1)
    // A season added to the diary moves the progress on the server
    vi.spyOn(api, 'get').mockResolvedValue({ data: [saved] })
    await toggle(2)
    const urls = put.mock.calls.map(([url]) => url)
    expect(urls.slice(0, 2)).toEqual(['/progress/1396', url])
    expect(router.currentRoute.value.path).toBe('/tv/1396')
    // Still followed, for a season to come
    expect(useProgressStore().findEntry(1396)).toBeTruthy()
  })

  it('offers nothing in the middle of a season, nor for what the diary already has', async () => {
    const confirm = vi.spyOn(useConfirmStore(), 'ask')
    useDiaryStore().loaded = true
    put.mockImplementation(async (_, body) => ({
      data: { tmdbId: 1396, status: 'available', next: { seasonNumber: 1 }, ...(body as object) },
    }))
    await (await mountSeason(1)).toggle(1)

    addToDiary({ seasonNumber: 1 })
    put.mockImplementation(async (_, body) => ({
      data: { tmdbId: 1396, status: 'finished', next: null, ...(body as object) },
    }))
    await (await mountSeason(1, { seasonNumber: 1, episodeNumber: 1 })).toggle(2)
    expect(confirm).not.toHaveBeenCalled()
  })

  it('does not follow the special episodes', async () => {
    expect((await mountSeason(0)).marks()).toEqual([])
  })
})
