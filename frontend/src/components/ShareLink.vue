<script setup lang="ts">
import BaseButton from '@/components/BaseButton.vue'
import { useUiStore } from '@/stores/uiStore'
import { Copy, Share2 } from '@lucide/vue'

const props = defineProps<{
  link: string
  // What the apps of the phone say about the link
  title: string
}>()

const uiStore = useUiStore()
// Mostly on phones
const canShare = 'share' in navigator

// Separate from the creation of the link: a browser only copies or shares right after a click
const copy = async () => {
  try {
    await navigator.clipboard.writeText(props.link)
    uiStore.addToast('success', 'Lien copié')
  } catch {
    uiStore.addToast('error', 'Copie impossible, sélectionnez le lien')
  }
}

// Rejects when the user closes the menu
const share = () => navigator.share({ title: props.title, url: props.link }).catch(() => {})
</script>

<template>
  <p class="bg-ground w-full rounded-lg p-4 break-all select-all">{{ link }}</p>
  <div class="flex flex-wrap gap-3">
    <BaseButton :icon="Copy" @click="copy">Copier le lien</BaseButton>
    <BaseButton v-if="canShare" variant="secondary" :icon="Share2" @click="share">
      Partager
    </BaseButton>
    <slot />
  </div>
</template>
