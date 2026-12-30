<script setup lang="ts">
import { CircleAlert, CircleCheck, Info, TriangleAlert } from '@lucide/vue'
import { useUiStore, type Toast } from '@/stores/uiStore'

const uiStore = useUiStore()

const runAction = ({ id, action }: Toast) => {
  uiStore.removeToast(id)
  action?.run()
}

const styles = {
  success: { icon: CircleCheck, color: 'text-success' },
  error: { icon: CircleAlert, color: 'text-danger' },
  warning: { icon: TriangleAlert, color: 'text-warning' },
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
        <button
          v-if="toast.action"
          type="button"
          class="text-accent pointer-events-auto -my-3 -mr-2 min-h-11 shrink-0 px-2 font-bold underline-offset-4 hover:underline"
          @click="runAction(toast)"
        >
          {{ toast.action.label }}
        </button>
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
