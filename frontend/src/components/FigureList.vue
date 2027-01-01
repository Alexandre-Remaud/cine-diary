<script setup lang="ts">
defineProps<{
  figures: { label: string; value: string | number }[]
}>()
</script>

<template>
  <dl class="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
    <div v-for="{ label, value } in figures" :key="label" class="flex flex-col-reverse">
      <dt class="text-muted mt-1">{{ label }}</dt>
      <dd class="title text-6xl">{{ value }}</dd>
    </div>
  </dl>
</template>
