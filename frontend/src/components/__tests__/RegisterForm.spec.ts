import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { createPinia, setActivePinia } from 'pinia'
import RegisterForm from '../RegisterForm.vue'

const mountForm = async () => {
  setActivePinia(createPinia())
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:path(.*)*', component: { template: '<p />' } }],
  })
  await router.push('/register?invitation=abc')
  return mount(RegisterForm, {
    global: { plugins: [router] },
  })
}

describe('RegisterForm', () => {
  it('says which rules the password meets while it is typed', async () => {
    const wrapper = await mountForm()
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
    const wrapper = await mountForm()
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
