<script setup lang="ts">
import { Search } from '@lucide/vue'

defineProps<{
  label: string
}>()

const text = defineModel<string>({ required: true })
</script>

<template>
  <div class="relative w-full sm:w-64">
    <Search
      class="text-muted pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2"
    />
    <input
      v-model="text"
      type="search"
      autocomplete="off"
      maxlength="200"
      placeholder="Chercher un titre"
      :aria-label="label"
      class="field bg-surface placeholder:text-muted/70 min-h-11 w-full rounded-full pr-4 pl-11"
    />
  </div>
</template>
