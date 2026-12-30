import { describe, expect, it } from 'vitest'
import { mount, RouterLinkStub } from '@vue/test-utils'
import { createPinia } from 'pinia'
import RegisterForm from '../RegisterForm.vue'

const mountForm = () =>
  mount(RegisterForm, {
    global: {
      plugins: [createPinia()],
      mocks: { $router: {} },
      stubs: { RouterLink: RouterLinkStub },
    },
  })

describe('RegisterForm', () => {
  it('says whether the password is long enough while it is typed', async () => {
    const wrapper = mountForm()
    const input = wrapper.findAll('input[type="password"]')[0]!
    const rule = () => wrapper.get(`[id="${input.attributes('aria-describedby')}"]`).text()

    expect(rule()).toBe('Au moins 6 caractères : non respecté')
    await input.setValue('12345')
    expect(rule()).toContain(': non respecté')
    await input.setValue('123456')
    expect(rule()).toBe('Au moins 6 caractères : respecté')
  })

  it('marks a short password as refused, until it is long enough', async () => {
    const wrapper = mountForm()
    const input = wrapper.findAll('input[type="password"]')[0]!

    await input.setValue('123')
    await input.trigger('blur')
    expect(input.attributes('aria-invalid')).toBe('true')
    // The rule says it already, without a second message
    expect(wrapper.text()).not.toContain('doit contenir')

    await input.setValue('123456')
    expect(input.attributes('aria-invalid')).toBe('false')
  })
})
