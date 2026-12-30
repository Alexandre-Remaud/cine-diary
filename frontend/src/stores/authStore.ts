import { defineStore } from 'pinia'
import api from '@/plugins/axios'

type User = { id: number; email: string }

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null as User | null,
    pendingInit: null as Promise<void> | null,
  }),
  getters: {
    isAuthenticated: (state) => !!state.user,
  },
  actions: {
    // The session cookie is out of reach of the scripts, so only the API knows who is logged in.
    // Called before every navigation, but only asks once.
    initAuth() {
      this.pendingInit ??= api
        .get<{ user: User | null }>('/auth/me')
        .then((res) => {
          this.user = res.data.user
        })
        .catch(() => this.clearSession())
      return this.pendingInit
    },

    async login(email: string, password: string) {
      const res = await api.post<{ user: User }>('/auth/login', { email, password })
      this.user = res.data.user
    },

    async register(email: string, password: string) {
      const res = await api.post<{ user: User }>('/auth/register', { email, password })
      this.user = res.data.user
    },

    async logout() {
      await api.post('/auth/logout')
      this.clearSession()
    },

    clearSession() {
      this.user = null
    },
  },
})
