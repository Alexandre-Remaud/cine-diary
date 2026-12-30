import { beforeEach, describe, it, expect, vi } from 'vitest'

import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import App from '../App.vue'

describe('App', () => {
  beforeEach(() => {
    // Node >= 25 exposes its own localStorage global, which shadows the jsdom one
    vi.stubGlobal('localStorage', { getItem: () => null })
  })

  it('renders the navbar and the current route', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/:path(.*)*', component: { template: '<p>Page courante</p>' } }],
    })
    const wrapper = mount(App, { global: { plugins: [createPinia(), router] } })
    await flushPromises()

    expect(wrapper.text()).toContain('CineDiary')
    expect(wrapper.text()).toContain('Page courante')
  })
})
