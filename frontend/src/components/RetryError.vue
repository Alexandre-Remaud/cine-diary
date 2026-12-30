<script setup lang="ts">
import BaseButton from '@/components/BaseButton.vue'
import { RotateCcw } from '@lucide/vue'

defineProps<{
  message: string
}>()

const emit = defineEmits<{
  (e: 'retry'): void
}>()
</script>

<template>
  <div class="flex flex-wrap items-center gap-x-4 gap-y-3">
    <p role="alert" class="text-danger">{{ message }}</p>
    <BaseButton variant="secondary" :icon="RotateCcw" @click="emit('retry')">Réessayer</BaseButton>
  </div>
</template>
