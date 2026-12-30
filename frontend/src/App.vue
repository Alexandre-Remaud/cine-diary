<script setup lang="ts">
import { RouterView, useRouter } from 'vue-router'
import AppNavbar from './components/AppNavbar.vue'
import AppTabBar from './components/AppTabBar.vue'
import ConfirmDialog from './components/ConfirmDialog.vue'
import { onMounted, ref, watch } from 'vue'
import ToastContainer from './components/ToastContainer.vue'
import AppFooter from './components/AppFooter.vue'
import { useAuthStore } from './stores/authStore'
import { useDiaryStore } from './stores/diaryStore'
import { useProgressStore } from './stores/progressStore'
import { useWatchlistStore } from './stores/watchlistStore'

const router = useRouter()
const authStore = useAuthStore()
const diaryStore = useDiaryStore()
const progressStore = useProgressStore()
const watchlistStore = useWatchlistStore()
// Not uiStore.isLoading: hiding the view during a login would empty its form
const isStarting = ref(true)

// Every poster shows whether the title is watched, in progress or listed
watch(
  () => authStore.user?.id,
  (userId) => {
    if (!userId) return
    diaryStore.load()
    progressStore.load()
    watchlistStore.load()
  },
  { immediate: true },
)

onMounted(async () => {
  try {
    // The first navigation waits for the session, see the guard in router/index.ts
    await router.isReady()
  } finally {
    isStarting.value = false
  }
})
</script>

<template>
  <div class="flex min-h-screen flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
    <AppNavbar />
    <ToastContainer />
    <main v-if="isStarting" class="flex flex-1 items-center justify-center" aria-busy="true">
      <p class="text-muted animate-pulse">Chargement...</p>
    </main>
    <main v-else class="flex flex-1 flex-col">
      <!-- Not fullPath: the search page updates its query as the user types -->
      <RouterView :key="$route.path" />
    </main>
    <AppFooter />
    <AppTabBar />
    <ConfirmDialog />
  </div>
</template>
