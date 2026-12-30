<script setup lang="ts">
import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-vue-next'
import { useUiStore } from '@/stores/uiStore'

const uiStore = useUiStore()

const styles = {
  success: { icon: CircleCheck, color: 'text-emerald-300' },
  error: { icon: CircleAlert, color: 'text-danger' },
  warning: { icon: TriangleAlert, color: 'text-amber-300' },
  info: { icon: Info, color: 'text-ink' },
}
</script>

<template>
  <div
    class="pointer-events-none fixed inset-x-4 top-18 z-50 md:top-20 md:right-8 md:left-auto"
    aria-live="polite"
  >
    <TransitionGroup name="toast" tag="div" class="flex flex-col items-center gap-2 md:items-end">
      <div
        v-for="toast in uiStore.toasts"
        :key="toast.id"
        class="bg-raised flex max-w-md items-center gap-3 rounded-lg px-4 py-3 shadow-xl shadow-black/40"
      >
        <component
          :is="styles[toast.type].icon"
          class="size-5 shrink-0"
          :class="styles[toast.type].color"
        />
        {{ toast.message }}
      </div>
    </TransitionGroup>
  </div>
</template>

<style>
.toast-enter-active,
.toast-leave-active {
  transition: all 0.3s ease;
}
.toast-enter-from {
  opacity: 0;
  transform: translateY(-10px);
}
.toast-enter-to {
  opacity: 1;
  transform: translateY(0);
}
.toast-leave-from {
  opacity: 1;
  transform: translateY(0);
}
.toast-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}
</style>
