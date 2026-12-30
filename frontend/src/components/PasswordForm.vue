<script setup lang="ts">
import { ref, watch } from 'vue'
import BaseButton from '@/components/BaseButton.vue'
import BaseInput from '@/components/BaseInput.vue'
import FormError from '@/components/FormError.vue'
import NewPasswordInput from '@/components/NewPasswordInput.vue'
import { useSaving } from '@/composables/useSaving'
import { useAuthStore } from '@/stores/authStore'
import { focusInvalidField } from '@/utils/focusInvalidField'
import { validateNewPassword, validatePasswordConfirmation } from '@/utils/validation'
import { Lock } from '@lucide/vue'

type Errors = { current: string | null; next: string | null; confirmation: string | null }

const authStore = useAuthStore()
const { saving, error, run } = useSaving()

const current = ref('')
const next = ref('')
const confirmation = ref('')
const errors = ref<Errors>({ current: null, next: null, confirmation: null })

watch([current, next, confirmation], () => (error.value = null))

const save = async (event: Event) => {
  errors.value = {
    current: current.value ? null : 'Veuillez saisir votre mot de passe actuel',
    next: validateNewPassword(next.value),
    confirmation: validatePasswordConfirmation(next.value, confirmation.value),
  }
  if (Object.values(errors.value).some(Boolean)) return focusInvalidField(event.target)

  const change = () => authStore.changePassword(current.value, next.value)
  if (await run(change, 'Mot de passe changé')) {
    current.value = next.value = confirmation.value = ''
  }
}
</script>

<template>
  <form class="flex flex-col items-start gap-5" @submit.prevent="save" novalidate>
    <p class="text-muted">Vos autres appareils seront déconnectés.</p>
    <BaseInput
      label="Mot de passe actuel"
      type="password"
      v-model="current"
      autocomplete="current-password"
      :icon="Lock"
      :error="errors.current"
      class="w-full"
    />
    <NewPasswordInput
      label="Nouveau mot de passe"
      v-model="next"
      :error="errors.next"
      @blur="errors.next = next ? validateNewPassword(next) : null"
      class="w-full"
    />
    <BaseInput
      label="Confirmer le nouveau mot de passe"
      type="password"
      v-model="confirmation"
      autocomplete="new-password"
      :icon="Lock"
      :error="errors.confirmation"
      class="w-full"
    />
    <FormError :message="error" />
    <BaseButton type="submit" :loading="saving">Changer le mot de passe</BaseButton>
  </form>
</template>
