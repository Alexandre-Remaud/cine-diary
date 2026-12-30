import { nextTick } from 'vue'

// Shows where the problem is, and has screen readers read its message
export async function focusInvalidField(form: EventTarget | null) {
  await nextTick()
  ;(form as HTMLFormElement | null)?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
}
