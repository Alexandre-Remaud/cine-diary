<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { LogOut, Search, User } from '@lucide/vue'
import BaseButton from '@/components/BaseButton.vue'
import { useLogout } from '@/composables/useLogout'
import { useAuthStore } from '@/stores/authStore'

const authStore = useAuthStore()
const logout = useLogout()

const linkClasses =
  'border-b-2 border-transparent py-1 whitespace-nowrap text-muted transition-colors hover:text-ink aria-[current=page]:border-accent aria-[current=page]:text-ink'
</script>

<template>
  <nav class="gutter bg-ground/85 sticky top-0 z-40 backdrop-blur-md" aria-label="Principale">
    <div class="flex h-14 items-center gap-4 md:h-16 lg:gap-8">
      <RouterLink to="/" class="title flex shrink-0 items-center gap-2 text-3xl">
        <img src="/favicon.svg?v=2" alt="" class="size-7" />CineDiary
      </RouterLink>

      <div class="hidden shrink-0 grow items-center gap-4 font-medium md:flex lg:gap-6">
        <template v-if="authStore.isAuthenticated">
          <RouterLink to="/movies" :class="linkClasses">Films</RouterLink>
          <RouterLink to="/tvshow" :class="linkClasses">Séries</RouterLink>
          <RouterLink to="/journal" :class="linkClasses">Journal</RouterLink>
          <RouterLink to="/a-voir" :class="linkClasses">À voir</RouterLink>
        </template>
      </div>

      <!-- In the top bar on phones too: the tab bar at the bottom is already full -->
      <RouterLink
        v-if="authStore.isAuthenticated"
        to="/recherche"
        class="text-muted hover:text-ink aria-[current=page]:text-ink -mr-2 ml-auto flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 font-medium transition-colors md:mr-0"
      >
        <Search class="size-6 md:size-5" /><span class="max-lg:sr-only">Rechercher</span>
      </RouterLink>

      <div class="hidden min-w-0 items-center gap-2 md:flex">
        <BaseButton v-if="!authStore.isAuthenticated" to="/login" size="sm">
          Se connecter
        </BaseButton>
        <template v-else>
          <RouterLink
            to="/profile"
            class="text-muted hover:text-ink aria-[current=page]:text-ink flex min-w-0 items-center gap-2 px-2 transition-colors"
          >
            <User class="size-5 shrink-0" />
            <span class="max-w-56 truncate">{{ authStore.displayName }}</span>
          </RouterLink>
          <BaseButton variant="text" size="sm" :icon="LogOut" class="shrink-0" @click="logout">
            <span class="max-lg:sr-only">Déconnexion</span>
          </BaseButton>
        </template>
      </div>
    </div>
  </nav>
</template>
