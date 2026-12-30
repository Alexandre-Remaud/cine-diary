<script setup lang="ts">
import { RouterView, useRouter } from 'vue-router'
import AppNavbar from './components/AppNavbar.vue'
import AppTabBar from './components/AppTabBar.vue'
import { onMounted, ref } from 'vue'
import ToastContainer from './components/ToastContainer.vue'
import AppFooter from './components/AppFooter.vue'

const router = useRouter()
// Not uiStore.isLoading: hiding the view during a login would empty its form
const isStarting = ref(true)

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
  </div>
</template>
