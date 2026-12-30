import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useUiStore } from '../uiStore'

describe('addToast', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    setActivePinia(createPinia())
  })
  afterEach(() => vi.useRealTimers())

  it('says the same thing only once, until the last time it was asked has passed', () => {
    const store = useUiStore()
    store.addToast('error', 'TMDB ne répond pas')
    vi.advanceTimersByTime(2000)
    store.addToast('error', 'TMDB ne répond pas')
    store.addToast('error', 'Titre introuvable')
    expect(store.toasts.map(({ message }) => message)).toEqual([
      'TMDB ne répond pas',
      'Titre introuvable',
    ])

    vi.advanceTimersByTime(2000)
    expect(store.toasts).toHaveLength(2)
    vi.advanceTimersByTime(1000)
    expect(store.toasts).toHaveLength(0)
  })

  it('leaves the time to use its action', () => {
    const store = useUiStore()
    store.addToast('success', 'Retiré', { label: 'Annuler', run: () => {} })
    vi.advanceTimersByTime(7000)
    expect(store.toasts).toHaveLength(1)
    vi.advanceTimersByTime(1000)
    expect(store.toasts).toHaveLength(0)
  })
})
