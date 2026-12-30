<script setup lang="ts">
import BaseButton from '@/components/BaseButton.vue'
import { useLogout } from '@/composables/useLogout'
import { useAuthStore } from '@/stores/authStore'
import { BookOpen, LogOut } from 'lucide-vue-next'

const authStore = useAuthStore()
const logout = useLogout()
</script>

<template>
  <div class="gutter pt-10 pb-8 md:pt-14">
    <h1 class="title text-7xl md:text-9xl">Profil</h1>
    <p class="text-muted mt-8">Connecté avec</p>
    <p class="text-xl font-semibold break-words">{{ authStore.user?.email }}</p>
    <div class="mt-8 flex flex-wrap gap-3">
      <BaseButton to="/journal" :icon="BookOpen">Mon journal</BaseButton>
      <BaseButton variant="ghost" :icon="LogOut" @click="logout">Déconnexion</BaseButton>
    </div>
  </div>
</template>
