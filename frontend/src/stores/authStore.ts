import { defineStore } from 'pinia'
import type { AxiosError } from 'axios'
import api from '@/plugins/axios'
import { solveChallenge } from '@/utils/challenge'
import type { Challenge } from '@shared/types/challenge.d.ts'

type User = { id: number; email: string; nickname: string | null; isAdmin: boolean }
type Session = { user: User | null; registrationOpen: boolean; mailAvailable: boolean }

const inForm = { errorInForm: true }

const SESSION_RETRY_MS = 1000

// An API that is restarting must not send a logged in user to the login page. Only the last
// failure is worth a toast.
async function fetchSession(retries = 3): Promise<Session> {
  try {
    const { data } = await api.get<Session>('/auth/me', { errorInForm: retries > 0 })
    return data
  } catch (err) {
    const status = (err as AxiosError).response?.status ?? 500
    if (!retries || status < 500) throw err
    await new Promise((resolve) => setTimeout(resolve, SESSION_RETRY_MS))
    return fetchSession(retries - 1)
  }
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null as User | null,
    // Else an account can only be created with an invitation
    registrationOpen: false,
    // Else a forgotten password takes a link made by the administrator
    mailAvailable: false,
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
      this.pendingInit ??= fetchSession()
        .then(({ user, registrationOpen, mailAvailable }) => {
          this.user = user
          this.registrationOpen = registrationOpen
          this.mailAvailable = mailAvailable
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

    async register(email: string, password: string, invitation?: string) {
      const body = { email, password, invitation }
      const res = await api.post<{ user: User }>('/auth/register', body, inForm)
      this.user = res.data.user
    },

    // The answer is the same whether the email has an account or not
    async requestLink(path: 'signup' | 'forgot-password', email: string) {
      const { data } = await api.get<Challenge>('/auth/challenge', inForm)
      await api.post(`/auth/${path}`, { email, proof: await solveChallenge(data) }, inForm)
    },

    async confirmSignup(token: string, password: string) {
      const res = await api.post<{ user: User }>(
        '/auth/signup/confirm',
        { token, password },
        inForm,
      )
      this.user = res.data.user
    },

    async resetPassword(token: string, password: string) {
      const res = await api.post<{ user: User }>(
        '/auth/reset-password',
        { token, password },
        inForm,
      )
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

    // Refused by the API to anyone but the administrator
    async createInvitation() {
      const res = await api.post<{ invitation: string }>('/auth/invitations', null, inForm)
      return res.data.invitation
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
