<script setup lang="ts">
import BaseButton from '@/components/BaseButton.vue'

defineProps<{
  count: number
  total: number
}>()

const emit = defineEmits<{
  (e: 'reset'): void
}>()
</script>

<template>
  <div class="mt-4 flex flex-wrap items-center gap-x-4" role="status">
    <p class="text-muted">{{ count }} {{ count > 1 ? 'titres' : 'titre' }} sur {{ total }}</p>
    <BaseButton variant="text" size="sm" @click="emit('reset')">Effacer les filtres</BaseButton>
  </div>
</template>
