<script setup lang="ts" generic="T extends string | number">
import { ChevronDown } from '@lucide/vue'

// The attributes, such as the label, belong to the field and not to its wrapper
defineOptions({ inheritAttrs: false })

defineProps<{
  options: readonly { value: T; label: string }[]
}>()

const model = defineModel<T>({ required: true })
</script>

<template>
  <span class="relative inline-flex">
    <select
      v-model="model"
      v-bind="$attrs"
      class="bg-raised hover:bg-line min-h-11 cursor-pointer appearance-none rounded-full pr-10 pl-4 font-semibold transition-colors"
    >
      <option v-for="{ value, label } in options" :key="value" :value="value">{{ label }}</option>
    </select>
    <ChevronDown
      class="text-muted pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2"
    />
  </span>
</template>
