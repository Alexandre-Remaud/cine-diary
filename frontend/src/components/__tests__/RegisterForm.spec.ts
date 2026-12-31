import { describe, expect, it } from 'vitest'
import { mount, RouterLinkStub } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { useAuthStore } from '@/stores/authStore'
import RegisterForm from '../RegisterForm.vue'

const mountForm = () => {
  const pinia = createPinia()
  setActivePinia(pinia)
  useAuthStore().registrationOpen = true
  return mount(RegisterForm, {
    global: {
      plugins: [pinia],
      mocks: { $router: {}, $route: { query: {} } },
      stubs: { RouterLink: RouterLinkStub },
    },
  })
}

describe('RegisterForm', () => {
  it('says which rules the password meets while it is typed', async () => {
    const wrapper = mountForm()
    const input = wrapper.findAll('input[type="password"]')[0]!
    const met = () =>
      wrapper
        .get(`[id="${input.attributes('aria-describedby')}"]`)
        .findAll('li')
        .map((rule) => !rule.text().includes('non respecté'))

    expect(met()).toEqual([false, false, false])
    await input.setValue('abcdefgh')
    expect(met()).toEqual([true, false, false])
    await input.setValue('abc1')
    expect(met()).toEqual([false, true, false])
    // Neither an accent nor a space is a special character
    await input.setValue('été abc 1')
    expect(met()).toEqual([true, true, false])
    await input.setValue('abcdef1!')
    expect(met()).toEqual([true, true, true])
  })

  it('marks an incomplete password as refused, until the rules are met', async () => {
    const wrapper = mountForm()
    const input = wrapper.findAll('input[type="password"]')[0]!

    await input.setValue('abc')
    await input.trigger('blur')
    expect(input.attributes('aria-invalid')).toBe('true')
    // The rules say it already, without a second message
    expect(wrapper.text()).not.toContain('ne respecte pas')

    await input.setValue('abcdef1!')
    expect(input.attributes('aria-invalid')).toBe('false')
  })
})
