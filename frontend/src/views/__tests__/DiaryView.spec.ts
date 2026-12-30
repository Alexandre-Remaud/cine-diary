import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import type { DiaryEntry } from '@shared/types/diary.d.ts'
import type { ProgressEntry } from '@shared/types/progress.d.ts'
import DiaryView from '../DiaryView.vue'
import { useDiaryStore } from '@/stores/diaryStore'
import { useProgressStore } from '@/stores/progressStore'

const page = { template: '<div />' }

const mountJournal = async (url: string, abandoned: boolean, entries: DiaryEntry[] = []) => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/:type/:id', name: 'MediaDetail', component: page },
      { path: '/:other(.*)*', component: page },
    ],
  })
  await router.push(url)
  const diaryStore = useDiaryStore()
  vi.spyOn(diaryStore, 'load').mockResolvedValue()
  diaryStore.$patch({ loaded: true, entries })
  const status = abandoned ? 'abandoned' : 'available'
  useProgressStore().entries = [
    { tmdbId: 1, title: 'Lost', posterPath: null, seasonNumber: 2, episodeNumber: 5, status },
  ] as ProgressEntry[]
  const wrapper = mount(DiaryView, { global: { plugins: [router] } })
  await flushPromises()
  return wrapper
}
const types = (wrapper: Awaited<ReturnType<typeof mountJournal>>) =>
  wrapper.findAll('[aria-label=Type] option').map((option) => option.text())

describe('abandoned shows in the diary', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('are found with the type filter, even with an empty diary', async () => {
    const wrapper = await mountJournal('/journal?type=abandoned', true)
    expect(wrapper.find('[aria-label=Note]').exists()).toBe(false)
    expect(wrapper.get('li').text()).toContain('Lost')
    expect(wrapper.get('li').text()).toContain('Arrêtée après S2 É5')
  })

  it('only add their filter when there are some', async () => {
    const entry = { mediaType: 'movie', tmdbId: 2, title: 'Alien', seasonNumber: null }
    const entries = [{ ...entry, rating: null, lastWatchedAt: null }] as DiaryEntry[]
    expect(types(await mountJournal('/journal', false, entries))).toHaveLength(3)
    const wrapper = await mountJournal('/journal', true, entries)
    expect(types(wrapper)).toContain('Séries abandonnées')
    expect(wrapper.text()).not.toContain('Lost')
  })
})
