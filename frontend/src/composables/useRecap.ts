import { onMounted, ref, type Ref } from 'vue'
import api, { formErrorMessage } from '@/plugins/axios'
import type { Recap } from '@shared/types/recap.d.ts'

// The page shows the error itself
export function useRecap<T extends Recap>(path: string) {
  const recap = ref(null) as Ref<T | null>
  const error = ref<string | null>(null)

  const load = async () => {
    error.value = null
    try {
      recap.value = (await api.get<T>(`/recap/${path}`, { errorInForm: true })).data
    } catch (err) {
      error.value = formErrorMessage(err)
    }
  }
  onMounted(load)

  return { recap, error, load }
}
