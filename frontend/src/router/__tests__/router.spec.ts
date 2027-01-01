import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import router from '..'
import LoginForm from '@/components/LoginForm.vue'
import RegisterForm from '@/components/RegisterForm.vue'
import api from '@/plugins/axios'
import { useAuthStore } from '@/stores/authStore'

const user = { id: 1, email: 'test@example.com', nickname: null, isAdmin: false }
const currentPath = () => router.currentRoute.value.fullPath
const loginPath = (redirect: string) =>
  router.resolve({ name: 'Login', query: { redirect } }).fullPath

describe('access to the pages', () => {
  beforeEach(async () => {
    vi.restoreAllMocks()
    setActivePinia(createPinia())
    vi.spyOn(api, 'get').mockResolvedValue({ data: { user: null, registrationOpen: true } })
    await router.push('/')
  })

  it('leaves the home page open to guests', () => {
    expect(currentPath()).toBe('/')
  })

  it('leaves a shared recap open to guests', async () => {
    await router.push('/bilan/abc')
    expect(currentPath()).toBe('/bilan/abc')
  })

  it.each([
    '/movies',
    '/tvshow',
    '/movie/27205',
    '/recherche?q=alien&type=tv',
    '/journal',
    '/journal/bilan/2026',
  ])('asks guests to log in: %s', async (path) => {
    await router.push(path)
    expect(currentPath()).toBe(loginPath(path))
  })

  it('keeps the accounts for the administrator', async () => {
    useAuthStore().user = user
    await router.push('/comptes')
    expect(currentPath()).toBe('/403')
    useAuthStore().user = { ...user, isAdmin: true }
    await router.push('/comptes')
    expect(currentPath()).toBe('/comptes')
  })

  const submitPassword = async () => {
    vi.spyOn(api, 'post').mockResolvedValue({ data: { user } })
    const wrapper = mount(RegisterForm, { global: { plugins: [router] } })
    expect(wrapper.find('input[type="email"]').exists()).toBe(false)
    for (const input of wrapper.findAll('input[type="password"]')) await input.setValue('abcdef1!')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    await vi.waitFor(() => expect(router.currentRoute.value.name).toBe('Home'))
  }

  const submit = async (form: typeof LoginForm | typeof RegisterForm) => {
    vi.spyOn(api, 'post').mockResolvedValue({ data: { user } })
    const wrapper = mount(form, { global: { plugins: [router] } })
    await wrapper.get('input[type="email"]').setValue(user.email)
    for (const input of wrapper.findAll('input[type="password"]')) await input.setValue('abcdef1!')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    await vi.waitFor(() => expect(router.currentRoute.value.meta.guest).toBeUndefined())
  }

  it.each([
    ['/recherche?q=alien', '/recherche?q=alien'],
    ['https://example.com', '/'],
    ['//example.com', '/'],
    ['/\\example.com', '/'],
  ])(
    'goes from the login to the page asked for, if it is one of the app: %s',
    async (redirect, path) => {
      await router.push(loginPath(redirect))
      await submit(LoginForm)
      expect(currentPath()).toBe(path)
    },
  )

  it('goes from the sign up to the page asked for', async () => {
    await router.push('/register?invitation=abc&redirect=/movies')
    await submit(RegisterForm)
    expect(currentPath()).toBe('/movies')
  })

  it('needs the link of an invitation to sign up once registration is closed', async () => {
    useAuthStore().registrationOpen = false
    await router.push('/register')
    const wrapper = mount(RegisterForm, { global: { plugins: [router] } })
    expect(wrapper.find('form').exists()).toBe(false)

    await router.push('/register?invitation=abc')
    await submit(RegisterForm)
    expect(api.post).toHaveBeenCalledWith(
      '/auth/register',
      expect.objectContaining({ email: user.email, invitation: 'abc' }),
      expect.anything(),
    )
    expect(currentPath()).toBe('/')
  })

  it('only asks for a password with the link received by email', async () => {
    await router.push('/register?token=abc')
    await submitPassword()
    expect(api.post).toHaveBeenCalledWith(
      '/auth/signup/confirm',
      { token: 'abc', password: 'abcdef1!' },
      expect.anything(),
    )
    expect(currentPath()).toBe('/')
  })

  it('asks to log in again when the session ends on a page', async () => {
    useAuthStore().user = user
    await router.push('/movie/27205')
    vi.restoreAllMocks()
    api.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
      const response = { status: 401, data: {}, statusText: '', headers: {}, config }
      throw new AxiosError('Request failed', undefined, config, null, response)
    }

    await expect(api.get('/tmdb/movie/27205')).rejects.toThrow()
    await vi.waitFor(() => expect(currentPath()).toBe(loginPath('/movie/27205')))
  })
})
