<script setup lang="ts">
import { CircleAlert } from '@lucide/vue'

defineProps<{ message: string | null }>()
</script>

<template>
  <p
    v-if="message"
    role="alert"
    class="border-danger text-danger flex w-full items-start gap-3 rounded-lg border px-4 py-3 font-semibold"
  >
    <CircleAlert class="mt-0.5 size-5 shrink-0" aria-hidden="true" />
    {{ message }}
  </p>
</template>
