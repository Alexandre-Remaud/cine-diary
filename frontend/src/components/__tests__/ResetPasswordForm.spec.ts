import { beforeEach, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import api from '@/plugins/axios'
import router from '@/router'
import { useAuthStore } from '@/stores/authStore'
import ResetPasswordForm from '../ResetPasswordForm.vue'

const user = { id: 1, email: 'test@example.com', nickname: null, isAdmin: false }

beforeEach(() => {
  vi.restoreAllMocks()
  setActivePinia(createPinia())
  vi.spyOn(api, 'get').mockResolvedValue({ data: { user: null, registrationOpen: false } })
})

it('sends the token of the link with the new password, then opens the app', async () => {
  const post = vi.spyOn(api, 'post').mockResolvedValue({ data: { user } })
  await router.push('/reset-password?token=abc')
  const wrapper = mount(ResetPasswordForm, { global: { plugins: [router] } })
  const [password, confirmation] = wrapper.findAll('input[type="password"]')

  await password!.setValue('abcdef1!')
  await confirmation!.setValue('different1!')
  await wrapper.get('form').trigger('submit')
  expect(post).not.toHaveBeenCalled()

  await confirmation!.setValue('abcdef1!')
  await wrapper.get('form').trigger('submit')
  await flushPromises()
  expect(post.mock.calls[0]!.slice(0, 2)).toEqual([
    '/auth/reset-password',
    { token: 'abc', password: 'abcdef1!' },
  ])
  expect(useAuthStore().user).toEqual(user)
  await vi.waitFor(() => expect(router.currentRoute.value.fullPath).toBe('/'))
})

it('asks for the whole link when the token is missing', async () => {
  await router.push('/reset-password')
  const wrapper = mount(ResetPasswordForm, { global: { plugins: [router] } })
  expect(wrapper.find('form').exists()).toBe(false)
  expect(wrapper.text()).toContain('incomplet')
})
