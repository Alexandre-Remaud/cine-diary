<script setup lang="ts">
defineProps<{
  title: string
}>()
</script>

<template>
  <div class="gutter spotlight flex flex-1 flex-col justify-center py-12">
    <div class="mx-auto w-full max-w-md">
      <h1 class="title mb-8 text-6xl">{{ title }}</h1>
      <slot />
    </div>
  </div>
</template>
