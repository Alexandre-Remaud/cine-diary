import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import LoadState from '../LoadState.vue'

const load = vi.fn(async () => {})
const mountState = (state: { entries?: unknown[]; loaded?: boolean; error?: string }) =>
  mount(LoadState, {
    props: { store: { entries: [], loaded: false, error: null, load, ...state } },
    slots: { default: 'Contenu', empty: 'Vide' },
  })

describe('LoadState', () => {
  it('tells a list still loading from an empty one', () => {
    expect(mountState({}).text()).toBe('Chargement...')
    expect(mountState({ loaded: true }).text()).toBe('Vide')
  })

  it('keeps the list on screen when it can not be refreshed', () => {
    expect(mountState({ entries: [1], loaded: true, error: 'Panne' }).text()).toBe('Contenu')
  })

  it('offers to try again when nothing could be loaded', async () => {
    const wrapper = mountState({ error: 'Panne' })
    expect(wrapper.get('[role=alert]').text()).toBe('Panne')
    await wrapper.get('button').trigger('click')
    expect(load).toHaveBeenCalledOnce()
  })
})
