import { beforeEach, describe, expect, it, vi } from 'vitest'
import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { createPinia, setActivePinia } from 'pinia'
import api from '../axios'
import { useAuthStore } from '@/stores/authStore'
import { useUiStore } from '@/stores/uiStore'

type Reply = { status: number; data: unknown }

const calls: string[] = []

function mockServer(reply: (path: string, config: InternalAxiosRequestConfig) => Reply) {
  const adapter = async (config: InternalAxiosRequestConfig) => {
    const path = new URL(axios.getUri(config)).pathname.replace(/^\/api/, '')
    calls.push(path)
    const response = { ...reply(path, config), statusText: '', headers: {}, config }
    if (response.status >= 400) {
      throw new AxiosError('Request failed', undefined, config, null, response)
    }
    return response
  }
  api.defaults.adapter = adapter
  axios.defaults.adapter = adapter
}

describe('axios plugin', () => {
  const removeItem = vi.fn()

  beforeEach(() => {
    calls.length = 0
    removeItem.mockClear()
    setActivePinia(createPinia())
    vi.stubGlobal('localStorage', { getItem: () => 'expired', setItem: vi.fn(), removeItem })
  })

  it('rejects a refused login without trying to refresh the session', async () => {
    mockServer(() => ({ status: 401, data: { message: 'Mot de passe incorrect' } }))

    await expect(useAuthStore().login('test@example.com', 'wrong')).rejects.toThrow()

    expect(calls).toEqual(['/auth/login'])
    expect(useUiStore().toasts.map((t) => t.message)).toEqual(['Mot de passe incorrect'])
  })

  it('clears the session once when the refresh is refused, even with parallel requests', async () => {
    mockServer(() => ({ status: 401, data: {} }))
    const authStore = useAuthStore()
    authStore.token = 'expired'

    const results = await Promise.allSettled([api.get('/a'), api.get('/b')])

    expect(results.map((r) => r.status)).toEqual(['rejected', 'rejected'])
    expect(calls.filter((c) => c === '/auth/refresh')).toHaveLength(1)
    expect(authStore.isAuthenticated).toBe(false)
    expect(removeItem).toHaveBeenCalledWith('token')
    expect(useUiStore().toasts).toHaveLength(1)
  })

  it('starts as a guest when the stored session has expired', async () => {
    mockServer(() => ({ status: 401, data: {} }))
    const authStore = useAuthStore()

    await authStore.initAuth()

    expect(authStore.isAuthenticated).toBe(false)
  })

  it('refreshes once and replays the parallel requests with the new token', async () => {
    mockServer((path, config) => {
      if (path === '/auth/refresh') return { status: 200, data: { accessToken: 'fresh' } }
      return config.headers.Authorization === 'Bearer fresh'
        ? { status: 200, data: path }
        : { status: 401, data: {} }
    })
    useAuthStore().token = 'expired'

    const results = await Promise.all([api.get('/a'), api.get('/b')])

    expect(results.map((r) => r.data)).toEqual(['/a', '/b'])
    expect(calls.filter((c) => c === '/auth/refresh')).toHaveLength(1)
  })
})
