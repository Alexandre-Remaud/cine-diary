<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import BaseButton from '@/components/BaseButton.vue'
import FormError from '@/components/FormError.vue'
import { useSaving } from '@/composables/useSaving'
import { useAuthStore } from '@/stores/authStore'
import { useUiStore } from '@/stores/uiStore'
import { Copy, Share2, UserPlus } from '@lucide/vue'

const authStore = useAuthStore()
const uiStore = useUiStore()
const router = useRouter()
const { saving, error, run } = useSaving()

const link = ref<string | null>(null)
// Mostly on phones
const canShare = 'share' in navigator

const invite = () =>
  run(async () => {
    const invitation = await authStore.createInvitation()
    const { href } = router.resolve({ name: 'Register', query: { invitation } })
    link.value = new URL(href, location.origin).href
  }, 'Lien créé')

// Separate from the creation: a browser only copies or shares right after a click
const copy = async () => {
  try {
    await navigator.clipboard.writeText(link.value!)
    uiStore.addToast('success', 'Lien copié')
  } catch {
    uiStore.addToast('error', 'Copie impossible, sélectionnez le lien')
  }
}

// Rejects when the user closes the menu
const share = () => navigator.share({ title: 'CineDiary', url: link.value! }).catch(() => {})
</script>

<template>
  <div class="flex flex-col items-start gap-5">
    <p class="text-muted">
      Chaque lien permet de créer un seul compte, pendant 7&nbsp;jours. Il ne sera plus affiché
      ensuite.
    </p>
    <template v-if="link">
      <p class="bg-ground w-full rounded-lg p-4 break-all select-all">{{ link }}</p>
      <div class="flex flex-wrap gap-3">
        <BaseButton :icon="Copy" @click="copy">Copier le lien</BaseButton>
        <BaseButton v-if="canShare" variant="secondary" :icon="Share2" @click="share">
          Partager
        </BaseButton>
      </div>
    </template>
    <FormError :message="error" />
    <BaseButton
      :variant="link ? 'ghost' : undefined"
      :icon="UserPlus"
      :loading="saving"
      @click="invite"
    >
      {{ link ? 'Créer un autre lien' : 'Inviter quelqu’un' }}
    </BaseButton>
  </div>
</template>
