<script setup lang="ts">
import RetryError from '@/components/RetryError.vue'

// What a page shows of a list of the user. Once loaded, the list stays there even if it can not be
// refreshed: an outage must not take away what is already on screen.
defineProps<{
  store: {
    entries: readonly unknown[]
    loaded: boolean
    error: string | null
    load: () => Promise<void>
  }
}>()
</script>

<template>
  <slot v-if="store.entries.length" />
  <slot v-else-if="store.loaded" name="empty" />
  <RetryError v-else-if="store.error" :message="store.error" class="mt-8" @retry="store.load()" />
  <p v-else class="text-muted mt-8 animate-pulse">Chargement...</p>
</template>
