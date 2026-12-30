<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { LogOut, User } from 'lucide-vue-next'
import BaseButton from '@/components/BaseButton.vue'
import { useLogout } from '@/composables/useLogout'
import { useAuthStore } from '@/stores/authStore'

const authStore = useAuthStore()
const logout = useLogout()

const linkClasses =
  'border-b-2 border-transparent py-1 text-muted transition-colors hover:text-ink aria-[current=page]:border-accent aria-[current=page]:text-ink'
</script>

<template>
  <nav class="gutter bg-ground/85 sticky top-0 z-40 backdrop-blur-md" aria-label="Principale">
    <div class="flex h-14 items-center gap-8 md:h-16">
      <RouterLink to="/" class="title flex items-center gap-2 text-3xl">
        <img src="/favicon.svg" alt="" class="size-7" />CineDiary
      </RouterLink>

      <div class="hidden flex-1 items-center gap-6 font-medium md:flex">
        <RouterLink to="/movies" :class="linkClasses">Films</RouterLink>
        <RouterLink to="/tvshow" :class="linkClasses">Séries</RouterLink>
        <RouterLink v-if="authStore.isAuthenticated" to="/journal" :class="linkClasses">
          Journal
        </RouterLink>
        <RouterLink v-if="authStore.isAuthenticated" to="/a-voir" :class="linkClasses">
          À voir
        </RouterLink>
      </div>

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
            <span class="max-w-56 truncate">{{ authStore.user?.email }}</span>
          </RouterLink>
          <BaseButton variant="text" size="sm" :icon="LogOut" @click="logout">
            Déconnexion
          </BaseButton>
        </template>
      </div>
    </div>
  </nav>
</template>
