import axios from 'axios'
import { useAuthStore } from '@/stores/authStore'
import { useUiStore } from '@/stores/uiStore'
import router from '@/router'

const api = axios.create({ baseURL: '/api' })

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const uiStore = useUiStore()
    const authStore = useAuthStore()

    if (error.response?.status === 401 && error.config.url !== '/auth/login') {
      // Only once, even when several requests are refused together
      if (authStore.isAuthenticated) {
        authStore.clearSession()
        uiStore.addToast('error', 'Session expirée, veuillez vous reconnecter')
      }
      return Promise.reject(error)
    }

    const statusMessages: Record<number, string> = {
      400: 'Requête invalide',
      403: 'Accès refusé',
      404: 'Ressource introuvable',
      429: 'Trop de requêtes',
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
