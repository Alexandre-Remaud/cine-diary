import { AxiosError } from 'axios'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/authStore'
import { useUiStore } from '@/stores/uiStore'

export function useLogout() {
  const authStore = useAuthStore()
  const uiStore = useUiStore()
  const router = useRouter()

  return async () => {
    uiStore.startLoading()
    try {
      await authStore.logout()
      uiStore.addToast('info', 'Déconnexion réussie 👋')
      router.push('/')
    } catch (e) {
      // The axios plugin already shows a toast when the server answered
      if (!(e as AxiosError).response) uiStore.addToast('error', 'Erreur lors de la déconnexion')
    } finally {
      uiStore.stopLoading()
    }
  }
}
