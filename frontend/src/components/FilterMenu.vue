<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ChevronDown } from '@lucide/vue'

defineProps<{
  label: string
  // The current choice
  text: string
  active: boolean
  panelClass?: string
}>()

const emit = defineEmits<{ (e: 'open'): void; (e: 'close'): void }>()

const panelId = useId()
const route = useRoute()
const open = ref(false)
const root = ref<HTMLElement | null>(null)
const button = ref<HTMLButtonElement | null>(null)

const close = () => {
  if (!open.value) return
  open.value = false
  button.value?.focus()
}
const closeFromOutside = ({ target }: Event) => {
  if (!root.value?.contains(target as Node)) open.value = false
}

// However it is closed
watch(open, () => (open.value ? emit('open') : emit('close')))
watch(
  () => route.fullPath,
  () => (open.value = false),
)
onMounted(() => {
  document.addEventListener('pointerdown', closeFromOutside)
  document.addEventListener('focusin', closeFromOutside)
})
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', closeFromOutside)
  document.removeEventListener('focusin', closeFromOutside)
})
</script>

<template>
  <!-- Not positioned: the panel follows the edges of the header around it, right under the button -->
  <div ref="root" @keydown.esc="close">
    <button
      ref="button"
      type="button"
      class="bg-surface hover:bg-raised flex min-h-11 w-full items-center justify-between gap-3 rounded-full pr-4 pl-5 text-lg font-semibold ring-1 transition-colors ring-inset"
      :class="active ? 'text-accent ring-accent' : 'ring-line'"
      :aria-expanded="open"
      :aria-controls="panelId"
      @click="open = !open"
    >
      <span
        ><span class="sr-only">{{ label }}&nbsp;: </span>{{ text }}</span
      >
      <ChevronDown class="size-5 shrink-0 transition-transform" :class="{ 'rotate-180': open }" />
    </button>

    <div
      v-show="open"
      :id="panelId"
      class="bg-surface ring-line absolute right-(--gutter) z-30 mt-3 max-md:left-(--gutter) rounded-xl p-2 shadow-2xl ring-1 md:p-4"
      :class="panelClass"
    >
      <slot :close="close" />
    </div>
  </div>
</template>
