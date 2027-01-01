<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import BaseButton from '@/components/BaseButton.vue'
import FormError from '@/components/FormError.vue'
import ShareLink from '@/components/ShareLink.vue'
import { useSaving } from '@/composables/useSaving'
import { useAuthStore } from '@/stores/authStore'
import { UserPlus } from '@lucide/vue'

const authStore = useAuthStore()
const router = useRouter()
const { saving, error, run } = useSaving()

const link = ref<string | null>(null)

const invite = () =>
  run(async () => {
    const invitation = await authStore.createInvitation()
    const { href } = router.resolve({ name: 'Register', query: { invitation } })
    link.value = new URL(href, location.origin).href
  }, 'Lien créé')
</script>

<template>
  <div class="flex flex-col items-start gap-5">
    <p class="text-muted">
      Chaque lien permet de créer un seul compte, pendant 7&nbsp;jours. Il ne sera plus affiché
      ensuite.
    </p>
    <ShareLink v-if="link" :link="link" title="Déjà vu" />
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
