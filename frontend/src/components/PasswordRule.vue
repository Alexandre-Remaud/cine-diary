<script setup lang="ts">
import { computed } from 'vue'
import { Check, Circle, X } from '@lucide/vue'

const props = defineProps<{
  label: string
  met: boolean
  // Nothing is typed yet, so there is nothing to judge
  started: boolean
  refused?: boolean
}>()

const state = computed(() => {
  if (props.met) return { icon: Check, color: 'text-success', status: 'respecté' }
  const color = props.refused ? 'text-danger' : 'text-muted'
  return { icon: props.started ? X : Circle, color, status: 'non respecté' }
})
</script>

<template>
  <p class="flex items-center gap-2 text-sm" :class="state.color" aria-live="polite">
    <component :is="state.icon" class="size-4 shrink-0" aria-hidden="true" />
    <span>
      {{ label }}<span class="sr-only">&nbsp;: {{ state.status }}</span>
    </span>
  </p>
</template>
