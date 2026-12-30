<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { RouterLink } from 'vue-router'
import NavbarLinks from '@/components/NavbarLinks.vue'
import BaseButton from '@/components/BaseButton.vue'
import { useAuthStore } from '@/stores/authStore'
import { BookOpen, Film, Tv } from 'lucide-vue-next'

const authStore = useAuthStore()
const isOpen = ref(false)
const menuRef = ref<HTMLElement | null>(null)

const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape') {
    isOpen.value = false
  }
}

onMounted(() => {
  document.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  document.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <nav class="bg-gray-900 text-white relative">
    <div class="container mx-auto px-4">
      <div class="flex h-16 items-center justify-between">
        <RouterLink to="/" class="text-xl font-bold">CineDiary</RouterLink>
        <div class="hidden items-center gap-6 md:flex">
          <BaseButton to="/movies" type="button" variant="text" :icon="Film"> Films </BaseButton>
          <BaseButton to="/tvshow" type="button" variant="text" :icon="Tv"> Séries </BaseButton>
          <BaseButton
            v-if="authStore.isAuthenticated"
            to="/journal"
            type="button"
            variant="text"
            :icon="BookOpen"
          >
            Journal
          </BaseButton>
        </div>
        <div class="hidden items-center gap-4 py-2 md:flex">
          <NavbarLinks />
        </div>

        <div class="md:hidden">
          <button
            @click="isOpen = !isOpen"
            class="focus:outline-none"
            aria-label="Menu"
            :aria-expanded="isOpen"
            aria-controls="mobile-menu"
          >
            <svg
              v-if="!isOpen"
              class="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
            <svg v-else class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>

    <Transition name="slide-fade">
      <div
        v-if="isOpen"
        id="mobile-menu"
        ref="menuRef"
        class="md:hidden px-4 pb-4 bg-gray-800"
        tabindex="-1"
      >
        <NavbarLinks isMobile :onLinkClick="() => (isOpen = false)" />
      </div>
    </Transition>
  </nav>
</template>

<style>
.slide-fade-enter-active,
.slide-fade-leave-active {
  transition: all 0.3s ease;
}
.slide-fade-enter-from {
  opacity: 0;
  transform: translateY(-10px);
}
.slide-fade-enter-to {
  opacity: 1;
  transform: translateY(0);
}
.slide-fade-leave-from {
  opacity: 1;
  transform: translateY(0);
}
.slide-fade-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}
</style>
