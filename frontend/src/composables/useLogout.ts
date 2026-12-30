import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/authStore'
import { useUiStore } from '@/stores/uiStore'

export function useLogout() {
  const authStore = useAuthStore()
  const uiStore = useUiStore()
  const router = useRouter()

  return () => {
    uiStore.startLoading()
    try {
      authStore.logout()
      uiStore.addToast('info', 'Déconnexion réussie 👋')
      router.push('/')
    } finally {
      uiStore.stopLoading()
    }
  }
}
