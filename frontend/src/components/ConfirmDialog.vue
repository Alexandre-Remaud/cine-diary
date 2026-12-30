<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import BaseButton from '@/components/BaseButton.vue'
import { useConfirmStore } from '@/stores/confirmStore'

const confirmStore = useConfirmStore()
const route = useRoute()

const dialog = ref<HTMLDialogElement | null>(null)
let opener: HTMLElement | null = null

watch(
  () => confirmStore.question,
  async (question, previous) => {
    if (!question) {
      dialog.value?.close()
      // Not left to the browser: not all of them give the focus back
      opener?.focus()
      return
    }
    if (!previous) opener = document.activeElement as HTMLElement | null
    await nextTick()
    if (!dialog.value?.open) dialog.value?.showModal()
    // The harmless answer, so that pressing Enter too fast loses nothing
    dialog.value?.querySelector('button')?.focus()
  },
)

// The page that asked is gone, after the back button for instance
watch(
  () => route.path,
  () => confirmStore.answer(false),
)

// Escape can close the dialog without the cancel event, when pressed twice
const onClose = () => {
  if (!dialog.value?.open) confirmStore.answer(false)
}
</script>

<template>
  <dialog
    ref="dialog"
    class="bg-surface text-ink ring-line m-auto w-[calc(100%-2rem)] max-w-md rounded-xl shadow-2xl ring-1 shadow-black/50 backdrop:bg-black/70"
    aria-labelledby="confirm-title"
    aria-describedby="confirm-message"
    @cancel.prevent="confirmStore.answer(false)"
    @close="onClose"
    @click.self="confirmStore.answer(false)"
  >
    <!-- The padding is here: a click on the dialog itself is then one outside of it -->
    <div v-if="confirmStore.question" class="p-6">
      <h2 id="confirm-title" class="title text-3xl">{{ confirmStore.question.title }}</h2>
      <p id="confirm-message" class="mt-3 break-words">{{ confirmStore.question.message }}</p>
      <div class="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <BaseButton variant="secondary" @click="confirmStore.answer(false)">
          {{ confirmStore.question.cancelLabel ?? 'Annuler' }}
        </BaseButton>
        <BaseButton
          :variant="confirmStore.question.danger ? 'danger' : 'primary'"
          @click="confirmStore.answer(true)"
        >
          {{ confirmStore.question.confirmLabel }}
        </BaseButton>
      </div>
    </div>
  </dialog>
</template>
