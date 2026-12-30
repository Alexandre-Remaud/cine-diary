import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import ConfirmDialog from '../ConfirmDialog.vue'
import { useConfirmStore } from '@/stores/confirmStore'

const question = { title: 'Retirer ?', message: 'La note sera effacée.', confirmLabel: 'Retirer' }

const mountDialog = async () => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:path(.*)*', component: { template: '<p />' } }],
  })
  await router.push('/movie/1')
  const opener = document.body.appendChild(document.createElement('button'))
  opener.focus()
  const wrapper = mount(ConfirmDialog, { attachTo: document.body, global: { plugins: [router] } })
  return { wrapper, router, opener, store: useConfirmStore() }
}

describe('ConfirmDialog', () => {
  // jsdom has no modal dialog
  beforeAll(() => {
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true
    }
    HTMLDialogElement.prototype.close = function () {
      this.open = false
    }
  })

  beforeEach(() => {
    document.body.innerHTML = ''
    setActivePinia(createPinia())
  })

  it('focuses the cancel button, then gives the focus back', async () => {
    const { wrapper, opener, store } = await mountDialog()
    const answer = store.ask(question)
    await flushPromises()

    expect(wrapper.get('dialog').element.open).toBe(true)
    expect(wrapper.text()).toContain('La note sera effacée.')
    expect(document.activeElement?.textContent?.trim()).toBe('Annuler')

    await wrapper.findAll('button')[1]!.trigger('click')
    await flushPromises()
    expect(await answer).toBe(true)
    expect(wrapper.get('dialog').element.open).toBe(false)
    expect(document.activeElement).toBe(opener)
  })

  it('refuses on Escape, on a click outside and when the page changes', async () => {
    const { wrapper, router, store } = await mountDialog()

    let answer = store.ask(question)
    await flushPromises()
    await wrapper.get('dialog').trigger('cancel')
    expect(await answer).toBe(false)

    answer = store.ask(question)
    await flushPromises()
    await wrapper.get('dialog').trigger('click')
    expect(await answer).toBe(false)

    answer = store.ask(question)
    await flushPromises()
    await router.push('/journal')
    expect(await answer).toBe(false)
  })
})
