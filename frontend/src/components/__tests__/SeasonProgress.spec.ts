import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import SeasonItem from '../SeasonItem.vue'
import api from '@/plugins/axios'
import { useAuthStore } from '@/stores/authStore'
import { useConfirmStore } from '@/stores/confirmStore'
import { useProgressStore } from '@/stores/progressStore'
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

const mountSeason = async (
  seasonNumber: number,
  progress?: Pick<ProgressEntry, 'seasonNumber' | 'episodeNumber'>,
) => {
  const entries = progress ? [{ tmdbId: 1396, ...progress } as ProgressEntry] : []
  useProgressStore().$patch({ loaded: true, entries })
  const wrapper = mount(SeasonItem, {
    props: { show, season: season(seasonNumber) },
    global: { stubs: { DiaryPanel: true } },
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
    useAuthStore().user = { id: 1, email: 'test@example.com', nickname: null }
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

  it('does not follow the special episodes', async () => {
    expect((await mountSeason(0)).marks()).toEqual([])
  })
})
