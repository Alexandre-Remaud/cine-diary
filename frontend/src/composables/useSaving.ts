import { ref } from 'vue'
import type { AxiosError } from 'axios'
import { formErrorMessage } from '@/plugins/axios'
import { useUiStore } from '@/stores/uiStore'

export function useSaving() {
  const uiStore = useUiStore()
  const saving = ref(false)
  // Only for the requests sent with errorInForm
  const error = ref<string | null>(null)

  // Resolves to false when the action failed. With `undo`, the confirmation offers to go back.
  const run = async (
    action: () => Promise<void>,
    successMessage: string,
    undo?: () => Promise<void>,
  ): Promise<boolean> => {
    saving.value = true
    error.value = null
    try {
      await action()
      uiStore.addToast(
        'success',
        successMessage,
        undo && { label: 'Annuler', run: () => run(undo, 'Annulé') },
      )
      return true
    } catch (e) {
      const { config, response } = e as AxiosError
      if (config?.errorInForm) error.value = formErrorMessage(e)
      // The axios plugin already shows a toast when the server answered
      else if (!response) uiStore.addToast('error', 'Erreur lors de l’enregistrement')
      return false
    } finally {
      saving.value = false
    }
  }

  return { saving, error, run }
}
