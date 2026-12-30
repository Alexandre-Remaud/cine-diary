import { defineStore } from 'pinia'

export type ToastType = 'success' | 'error' | 'info' | 'warning'

export interface ToastAction {
  label: string
  run: () => unknown
}

// Long enough to read an action and reach it
const DURATION_MS = 3000
const ACTION_DURATION_MS = 8000

export interface Toast {
  id: number
  type: ToastType
  message: string
  action?: ToastAction
  timer: ReturnType<typeof setTimeout>
}

export const useUiStore = defineStore('ui', {
  state: () => ({
    isLoading: false as boolean,
    toasts: [] as Toast[],
    nextId: 1,
  }),
  actions: {
    startLoading() {
      this.isLoading = true
    },
    stopLoading() {
      this.isLoading = false
    },
    addToast(type: ToastType, message: string, action?: ToastAction) {
      // Several requests can fail together for the same reason: said once, for longer
      const same = this.toasts.find((toast) => toast.type === type && toast.message === message)
      if (same) clearTimeout(same.timer)
      const id = same?.id ?? this.nextId++
      const timer = setTimeout(
        () => this.removeToast(id),
        action ? ACTION_DURATION_MS : DURATION_MS,
      )
      if (same) Object.assign(same, { action, timer })
      else this.toasts.push({ id, type, message, action, timer })
    },
    removeToast(id: number) {
      this.toasts = this.toasts.filter((t) => t.id !== id)
    },
  },
})
