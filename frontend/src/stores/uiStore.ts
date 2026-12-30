import { defineStore } from 'pinia'

export type ToastType = 'success' | 'error' | 'info' | 'warning'

export interface Toast {
  id: number
  type: ToastType
  message: string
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
    addToast(type: ToastType, message: string) {
      // Several requests can fail together for the same reason: said once, for longer
      const same = this.toasts.find((toast) => toast.type === type && toast.message === message)
      if (same) clearTimeout(same.timer)
      const id = same?.id ?? this.nextId++
      const timer = setTimeout(() => this.removeToast(id), 3000)
      if (same) same.timer = timer
      else this.toasts.push({ id, type, message, timer })
    },
    removeToast(id: number) {
      this.toasts = this.toasts.filter((t) => t.id !== id)
    },
  },
})
