import { afterEach, describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import BaseRail from '../BaseRail.vue'

const visit = async (state: { position: number; scroll: object | null }) => {
  window.history.replaceState(state, '')
  const wrapper = mount(BaseRail, {
    props: { title: 'Films', items: [] as string[], itemKey: String, loading: true },
  })
  // The titles often come later than the page
  await wrapper.setProps({ items: ['a', 'b'], loading: false })
  await flushPromises()
  return { wrapper, list: wrapper.get('ul').element }
}

describe('BaseRail', () => {
  afterEach(() => window.history.replaceState(null, ''))

  it('comes back where it was, only when going back to the same page', async () => {
    const first = await visit({ position: 1, scroll: null })
    first.list.scrollLeft = 400
    first.wrapper.unmount()

    const next = await visit({ position: 2, scroll: null })
    expect(next.list.scrollLeft).toBe(0)
    next.wrapper.unmount()

    const back = await visit({ position: 1, scroll: { left: 0, top: 0 } })
    expect(back.list.scrollLeft).toBe(400)
    back.wrapper.unmount()

    // A new page of the history can take the place of the one left
    expect((await visit({ position: 1, scroll: null })).list.scrollLeft).toBe(0)
  })
})
