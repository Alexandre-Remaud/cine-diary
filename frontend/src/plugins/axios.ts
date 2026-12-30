import axios from 'axios'
import { useAuthStore } from '@/stores/authStore'
import { useUiStore } from '@/stores/uiStore'
import router from '@/router'

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

const api = axios.create({ baseURL, withCredentials: true })

let pendingRefresh: Promise<string> | null = null

// Uses plain axios: through `api`, a refused refresh would trigger another refresh
async function refreshToken(): Promise<string> {
  const authStore = useAuthStore()
  try {
    const res = await axios.post(`${baseURL}/auth/refresh`, {}, { withCredentials: true })
    const token: string = res.data.accessToken
    authStore.token = token
    return token
  } catch (error) {
    authStore.clearSession()
    useUiStore().addToast('error', 'Session expirée, veuillez vous reconnecter')
    throw error
  }
}

api.interceptors.request.use((config) => {
  const authStore = useAuthStore()
  if (authStore.token) {
    config.headers.Authorization = `Bearer ${authStore.token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const uiStore = useUiStore()
    const originalRequest = error.config

    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      originalRequest.url !== '/auth/login'
    ) {
      originalRequest._retry = true
      pendingRefresh ??= refreshToken().finally(() => {
        pendingRefresh = null
      })
      const token = await pendingRefresh
      originalRequest.headers.Authorization = `Bearer ${token}`
      return api(originalRequest)
    }

    const statusMessages: Record<number, string> = {
      400: 'Requête invalide',
      403: 'Accès refusé',
      404: 'Ressource introuvable',
      429: 'Trop de requête',
    }

    if (error.response) {
      const status = error.response.status
      const msg =
        error.response.data?.message ||
        statusMessages[status] ||
        (status >= 500 ? 'Erreur serveur, veuillez réessayer plus tard' : 'Une erreur est survenue')

      uiStore.addToast(status === 429 ? 'warning' : 'error', msg)

      if (status === 403) {
        router.push('/403')
      }
    }
    return Promise.reject(error)
  },
)

export default api
