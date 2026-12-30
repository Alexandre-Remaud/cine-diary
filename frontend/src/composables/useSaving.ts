import { ref } from 'vue'
import type { AxiosError } from 'axios'
import { useUiStore } from '@/stores/uiStore'

export function useSaving() {
  const uiStore = useUiStore()
  const saving = ref(false)

  // Resolves to false when the action failed
  const run = async (action: () => Promise<void>, successMessage: string) => {
    saving.value = true
    try {
      await action()
      uiStore.addToast('success', successMessage)
      return true
    } catch (e) {
      // The axios plugin already shows a toast when the server answered
      if (!(e as AxiosError).response) uiStore.addToast('error', 'Erreur lors de l’enregistrement')
      return false
    } finally {
      saving.value = false
    }
  }

  return { saving, run }
}
