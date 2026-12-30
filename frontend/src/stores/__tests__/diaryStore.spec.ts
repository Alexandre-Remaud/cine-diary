import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import type { DiaryEntry } from '@shared/types/diary.d.ts'
import api from '@/plugins/axios'
import { useDiaryStore } from '../diaryStore'

const entry = (tmdbId: number, day: string | null): DiaryEntry => {
  const date = day && `${day}T12:00:00.000Z`
  return {
    mediaType: 'movie',
    tmdbId,
    seasonNumber: null,
    title: `Film ${tmdbId}`,
    posterPath: null,
    firstWatchedAt: date,
    lastWatchedAt: date,
    rating: null,
    comment: null,
  }
}

describe('order of the diary', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it.each([
    ['2010-05-05', [2, 3, 1, 4]],
    [null, [2, 3, 1, 4]],
    ['2026-02-15', [2, 1, 3, 4]],
  ])('follows a viewing moved to %s', async (day, order) => {
    const store = useDiaryStore()
    store.entries = [entry(1, '2026-04-01'), entry(2, '2026-03-01'), entry(3, '2026-02-01')]
    store.entries.push(entry(4, null))
    const moved = entry(1, day)
    vi.spyOn(api, 'put').mockResolvedValue({ data: moved })

    await store.setDates(moved, moved)

    expect(store.entries.map(({ tmdbId }) => tmdbId)).toEqual(order)
  })
})
