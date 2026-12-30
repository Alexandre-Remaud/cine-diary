import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import SeasonList from '../SeasonList.vue'
import api from '@/plugins/axios'
import type { TmdbTvSeason, TmdbTvShow } from '@shared/types/tmdb.d.ts'

const show = { id: 1396, name: 'Breaking Bad', poster_path: null } as TmdbTvShow
const season = (season_number: number) =>
  ({
    id: season_number,
    season_number,
    name: '',
    episode_count: 7,
    poster_path: null,
  }) as TmdbTvSeason

const mountList = () =>
  mount(SeasonList, {
    props: { show, seasons: [season(0), season(1)] },
    global: { stubs: { DiaryPanel: true } },
  })

describe('SeasonList', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    setActivePinia(createPinia())
  })

  it('lists the special episodes last', () => {
    expect(
      mountList()
        .findAll('h3 span.title')
        .map((title) => title.text()),
    ).toEqual(['Saison 1', 'Épisodes spéciaux'])
  })

  it('loads the episodes once, when the season is opened', async () => {
    const get = vi.spyOn(api, 'get').mockResolvedValue({
      data: { episodes: [{ id: 1, episode_number: 1, name: 'Pilote', air_date: '2008-01-20' }] },
    })
    const wrapper = mountList()
    expect(get).not.toHaveBeenCalled()

    const button = wrapper.get('button')
    await button.trigger('click')
    await flushPromises()
    expect(get).toHaveBeenCalledWith('/tmdb/tv/1396/season/1')
    expect(wrapper.text()).toContain('1. Pilote')
    expect(wrapper.text()).toContain('20 janvier 2008')

    await button.trigger('click')
    expect(wrapper.get('#season-1').attributes('style')).toBe('display: none;')
    await button.trigger('click')
    expect(wrapper.get('#season-1').attributes('style')).toBeFalsy()
    expect(get).toHaveBeenCalledTimes(1)
  })

  it('tries again after a failure', async () => {
    const get = vi.spyOn(api, 'get').mockRejectedValueOnce(new Error('network'))
    const wrapper = mountList()
    const button = wrapper.get('button')
    await button.trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('n’ont pas pu être chargés')

    get.mockResolvedValueOnce({ data: { episodes: [] } })
    await button.trigger('click')
    await button.trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Aucun épisode annoncé')
  })
})
