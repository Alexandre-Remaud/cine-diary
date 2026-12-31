<script setup lang="ts">
import { computed, onMounted, reactive } from 'vue'
import BaseButton from '@/components/BaseButton.vue'
import LoadState from '@/components/LoadState.vue'
import api from '@/plugins/axios'
import { formatDate, formatDaysAgo } from '@/utils/date'
import type { AccountActivity } from '@shared/types/admin.d.ts'
import { ArrowLeft } from '@lucide/vue'

const ACTIVE_DAYS = 7

// Not in a store: nothing of it must stay for the next user of this device
const accounts = reactive({
  entries: [] as AccountActivity[],
  loaded: false,
  error: null as string | null,
  async load() {
    accounts.error = null
    try {
      accounts.entries = (await api.get<AccountActivity[]>('/admin/accounts')).data
      accounts.loaded = true
    } catch {
      accounts.error = 'Erreur lors du chargement des comptes'
    }
  },
})

const getFigures = ({ movies, shows, inProgress, toWatch, ratings }: AccountActivity) => [
  { label: movies > 1 ? 'Films' : 'Film', value: movies },
  { label: shows > 1 ? 'Séries' : 'Série', value: shows },
  { label: 'En cours', value: inProgress },
  { label: 'À voir', value: toWatch },
  { label: ratings > 1 ? 'Notes' : 'Note', value: ratings },
]

const totals = computed(() => {
  const { entries } = accounts
  const since = Date.now() - ACTIVE_DAYS * 24 * 60 * 60 * 1000
  const active = entries.filter(
    ({ lastSeenAt }) => lastSeenAt && new Date(lastSeenAt).getTime() > since,
  ).length
  const sum = (key: 'movies' | 'shows' | 'toWatch' | 'ratings') =>
    entries.reduce((total, account) => total + account[key], 0)
  return [
    { label: entries.length > 1 ? 'Comptes' : 'Compte', value: entries.length },
    { label: `Actifs sur ${ACTIVE_DAYS} jours`, value: active },
    { label: 'Titres vus', value: sum('movies') + sum('shows') },
    { label: 'À voir', value: sum('toWatch') },
    { label: 'Notes', value: sum('ratings') },
  ]
})

onMounted(() => accounts.load())
</script>

<template>
  <div class="gutter flex flex-1 flex-col pt-10 pb-8 md:pt-14">
    <h1 class="title text-7xl md:text-9xl">Comptes</h1>
    <BaseButton
      to="/profile"
      variant="secondary"
      size="sm"
      :icon="ArrowLeft"
      class="mt-6 self-start"
    >
      Profil
    </BaseButton>

    <LoadState :store="accounts">
      <dl class="mt-10 grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
        <div v-for="{ label, value } in totals" :key="label" class="flex flex-col-reverse">
          <dt class="text-muted mt-1">{{ label }}</dt>
          <dd class="title text-6xl">{{ value }}</dd>
        </div>
      </dl>

      <ul class="mt-12 grid gap-3">
        <li
          v-for="account in accounts.entries"
          :key="account.id"
          class="bg-surface grid items-center gap-x-8 gap-y-4 rounded-xl p-5 lg:grid-cols-[1fr_auto]"
        >
          <div class="min-w-0">
            <h2 class="text-lg font-semibold break-words">
              {{ account.nickname ?? account.email }}
            </h2>
            <p v-if="account.nickname" class="text-muted break-words">{{ account.email }}</p>
            <p class="text-muted">
              Inscrit le {{ formatDate(account.createdAt) }} ·
              {{
                account.lastSeenAt
                  ? `Dernière visite ${formatDaysAgo(account.lastSeenAt)}`
                  : 'Pas de visite récente'
              }}
            </p>
          </div>
          <dl class="grid grid-cols-5 gap-2 text-center lg:w-96">
            <div
              v-for="{ label, value } in getFigures(account)"
              :key="label"
              class="flex flex-col-reverse"
            >
              <dt class="text-muted text-[0.9375rem] whitespace-nowrap">{{ label }}</dt>
              <dd class="title text-3xl">{{ value }}</dd>
            </div>
          </dl>
        </li>
      </ul>
    </LoadState>
  </div>
</template>
