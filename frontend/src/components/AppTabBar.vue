<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { Bookmark, BookOpen, Film, House, LogIn, Tv, User } from '@lucide/vue'
import { useAuthStore } from '@/stores/authStore'

const authStore = useAuthStore()

const tabs = computed(() => [
  { to: '/', label: 'Accueil', icon: House },
  ...(authStore.isAuthenticated
    ? [
        { to: '/movies', label: 'Films', icon: Film },
        { to: '/tvshow', label: 'Séries', icon: Tv },
        { to: '/journal', label: 'Journal', icon: BookOpen },
        { to: '/a-voir', label: 'À voir', icon: Bookmark },
        { to: '/profile', label: 'Profil', icon: User },
      ]
    : [{ to: '/login', label: 'Connexion', icon: LogIn }]),
])
</script>

<template>
  <nav
    class="bg-surface border-line fixed inset-x-0 bottom-0 z-40 flex border-t pb-[env(safe-area-inset-bottom)] md:hidden"
    aria-label="Mobile"
  >
    <RouterLink
      v-for="tab in tabs"
      :key="tab.to"
      :to="tab.to"
      class="text-muted aria-[current=page]:text-accent flex h-16 flex-1 flex-col items-center justify-center gap-0.5 text-[0.8125rem] font-medium"
    >
      <component :is="tab.icon" class="size-6" />{{ tab.label }}
    </RouterLink>
  </nav>
</template>
