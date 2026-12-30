import axios, { type AxiosError, type AxiosResponse } from 'axios'
import { useAuthStore } from '@/stores/authStore'
import { useUiStore } from '@/stores/uiStore'
import router from '@/router'
import { getLoginRoute } from '@/utils/loginRedirect'

declare module 'axios' {
  interface AxiosRequestConfig {
    // The form that sends the request shows the error itself, instead of a toast
    errorInForm?: boolean
  }
}

const statusMessages: Record<number, string> = {
  400: 'Requête invalide',
  403: 'Accès refusé',
  404: 'Ressource introuvable',
  429: 'Trop de requêtes',
}

// A 401 elsewhere than on the login means the session is over
const isSessionExpired = (error: AxiosError) =>
  error.response?.status === 401 && error.config?.url !== '/auth/login'

const responseMessage = ({ status, data }: AxiosResponse) =>
  data?.message ||
  statusMessages[status] ||
  (status >= 500 ? 'Erreur serveur, veuillez réessayer plus tard' : 'Une erreur est survenue')

// What a form says about its failed request, nothing when the session is over
export function formErrorMessage(error: unknown) {
  const axiosError = error as AxiosError
  if (isSessionExpired(axiosError)) return null
  if (!axiosError.response) return 'Impossible de joindre le serveur, veuillez réessayer'
  // The API names what is wrong with a field next to its general message
  const data = axiosError.response.data as { details?: { message: string }[] } | null
  return data?.details?.[0]?.message ?? responseMessage(axiosError.response)
}

const api = axios.create({ baseURL: '/api' })

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const uiStore = useUiStore()
    const authStore = useAuthStore()

    if (isSessionExpired(error)) {
      // Only once, even when several requests are refused together
      if (authStore.isAuthenticated) {
        authStore.clearSession()
        uiStore.addToast('error', 'Session expirée, veuillez vous reconnecter')
        const { meta, fullPath } = router.currentRoute.value
        if (meta.requiresAuth) router.push(getLoginRoute(fullPath))
      }
      return Promise.reject(error)
    }

    if (error.response) {
      const status = error.response.status

      if (!error.config.errorInForm) {
        uiStore.addToast(status === 429 ? 'warning' : 'error', responseMessage(error.response))
      }

      if (status === 403) {
        router.push('/403')
      }
    }
    return Promise.reject(error)
  },
)

export default api
