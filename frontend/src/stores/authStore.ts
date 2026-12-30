import { defineStore } from 'pinia'
import api from '@/plugins/axios'

type User = { id: number; email: string; nickname: string | null }

const inForm = { errorInForm: true }

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null as User | null,
    pendingInit: null as Promise<void> | null,
  }),
  getters: {
    isAuthenticated: (state) => !!state.user,
    displayName: (state) => state.user?.nickname ?? state.user?.email,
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

    // The requests below come from a form, which shows why they failed
    async login(email: string, password: string) {
      const body = { email, password }
      const res = await api.post<{ user: User }>('/auth/login', body, inForm)
      this.user = res.data.user
    },

    async register(email: string, password: string) {
      const body = { email, password }
      const res = await api.post<{ user: User }>('/auth/register', body, inForm)
      this.user = res.data.user
    },

    async logout() {
      await api.post('/auth/logout')
      this.clearSession()
    },

    async setNickname(nickname: string) {
      const res = await api.patch<{ user: User }>('/auth/me', { nickname }, inForm)
      this.user = res.data.user
    },

    async changePassword(currentPassword: string, newPassword: string) {
      await api.put('/auth/password', { currentPassword, newPassword }, inForm)
    },

    async deleteAccount(password: string) {
      await api.delete('/auth/me', { ...inForm, data: { password } })
      this.clearSession()
    },

    clearSession() {
      this.user = null
    },
  },
})
