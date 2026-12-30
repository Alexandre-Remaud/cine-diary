<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  bars: { label: string; name: string; value: number }[]
}>()

const max = computed(() => Math.max(1, ...props.bars.map(({ value }) => value)))
</script>

<template>
  <ol class="flex h-52">
    <li v-for="bar in bars" :key="bar.name" class="flex min-w-0 flex-1 flex-col items-center">
      <span class="sr-only">{{ bar.name }}&nbsp;: {{ bar.value }}</span>
      <div
        class="border-line flex w-full flex-1 flex-col items-center justify-end border-b px-0.5"
        aria-hidden="true"
      >
        <span v-if="bar.value" class="text-[0.9375rem] font-semibold">{{ bar.value }}</span>
        <!-- The height left by the number above the bar -->
        <div
          class="bg-accent w-full max-w-6 rounded-t"
          :style="{ height: `calc((100% - 1.75rem) * ${bar.value / max})` }"
        ></div>
      </div>
      <span class="text-muted mt-1.5 text-[0.8125rem]" aria-hidden="true">{{ bar.label }}</span>
    </li>
  </ol>
</template>
