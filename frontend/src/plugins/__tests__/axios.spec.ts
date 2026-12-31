import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { createPinia, setActivePinia } from 'pinia'
import api, { formErrorMessage } from '../axios'
import { useAuthStore } from '@/stores/authStore'
import { useUiStore } from '@/stores/uiStore'

type Reply = { status: number; data: unknown }

const user = { id: 1, email: 'test@example.com', nickname: null, isAdmin: false }
const calls: string[] = []

function mockServer(reply: (path: string) => Reply) {
  api.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
    const path = config.url!
    calls.push(path)
    const response = { ...reply(path), statusText: '', headers: {}, config }
    if (response.status >= 400) {
      throw new AxiosError('Request failed', undefined, config, null, response)
    }
    return response
  }
}

const getToasts = () => useUiStore().toasts.map((toast) => toast.message)

describe('axios plugin', () => {
  beforeEach(() => {
    calls.length = 0
    setActivePinia(createPinia())
  })

  it('leaves a refused login to the form, without a toast', async () => {
    mockServer(() => ({ status: 401, data: { message: 'Email ou mot de passe incorrect' } }))

    const error = await useAuthStore()
      .login('test@example.com', 'wrong')
      .catch((e) => e)

    expect(formErrorMessage(error)).toBe('Email ou mot de passe incorrect')
    expect(getToasts()).toEqual([])
  })

  it('clears an expired session and says it once, even with parallel requests', async () => {
    mockServer(() => ({ status: 401, data: {} }))
    const authStore = useAuthStore()
    authStore.user = user

    const results = await Promise.allSettled([api.get('/a'), api.get('/b')])

    expect(results.map((result) => result.status)).toEqual(['rejected', 'rejected'])
    expect(authStore.isAuthenticated).toBe(false)
    expect(getToasts()).toEqual(['Session expirée, veuillez vous reconnecter'])
  })
})

describe('session', () => {
  beforeEach(() => {
    calls.length = 0
    setActivePinia(createPinia())
  })

  it('is read from the API, only once', async () => {
    mockServer(() => ({ status: 200, data: { user } }))
    const authStore = useAuthStore()

    await Promise.all([authStore.initAuth(), authStore.initAuth()])
    await authStore.initAuth()

    expect(authStore.user).toEqual(user)
    expect(calls).toEqual(['/auth/me'])
  })

  it('starts as a guest when nobody is logged in, or when the API is down', async () => {
    mockServer(() => ({ status: 200, data: { user: null } }))
    await useAuthStore().initAuth()
    expect(useAuthStore().isAuthenticated).toBe(false)

    setActivePinia(createPinia())
    vi.useFakeTimers()
    mockServer(() => ({ status: 500, data: {} }))
    const init = useAuthStore().initAuth()
    await vi.advanceTimersByTimeAsync(3000)
    vi.useRealTimers()
    await init
    expect(useAuthStore().isAuthenticated).toBe(false)
    expect(getToasts()).toHaveLength(1)
  })

  it('waits for an API that is restarting', async () => {
    mockServer(() =>
      calls.length < 3 ? { status: 500, data: {} } : { status: 200, data: { user } },
    )
    vi.useFakeTimers()
    const init = useAuthStore().initAuth()
    await vi.advanceTimersByTimeAsync(3000)
    vi.useRealTimers()
    await init
    expect(useAuthStore().user).toEqual(user)
    expect(getToasts()).toEqual([])
  })

  it('stays open when the logout fails, as the cookie is still there', async () => {
    mockServer(() => ({ status: 500, data: {} }))
    const authStore = useAuthStore()
    authStore.user = user

    await expect(authStore.logout()).rejects.toThrow()

    expect(authStore.isAuthenticated).toBe(true)
  })
})
