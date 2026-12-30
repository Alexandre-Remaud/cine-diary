import { defineStore } from 'pinia'
import { ref } from 'vue'

export interface Question {
  title: string
  message: string
  confirmLabel: string
  cancelLabel?: string
  // Red, for what cannot be undone
  danger?: boolean
}

// The questions of the app, asked by ConfirmDialog instead of window.confirm
export const useConfirmStore = defineStore('confirm', () => {
  const question = ref<Question | null>(null)
  let resolve: ((confirmed: boolean) => void) | null = null

  const answer = (confirmed: boolean) => {
    question.value = null
    resolve?.(confirmed)
    resolve = null
  }

  const ask = (next: Question) => {
    // Only one dialog at a time: the question it replaces is refused
    answer(false)
    question.value = next
    return new Promise<boolean>((settle) => (resolve = settle))
  }

  return { question, ask, answer }
})
