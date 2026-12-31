<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BaseButton from '@/components/BaseButton.vue'
import BaseInput from '@/components/BaseInput.vue'
import FormError from '@/components/FormError.vue'
import NewPasswordInput from '@/components/NewPasswordInput.vue'
import { useSaving } from '@/composables/useSaving'
import { useAuthStore } from '@/stores/authStore'
import { focusInvalidField } from '@/utils/focusInvalidField'
import { validateNewPassword, validatePasswordConfirmation } from '@/utils/validation'
import { Lock } from '@lucide/vue'

const authStore = useAuthStore()
const route = useRoute()
const router = useRouter()
const { saving, error, run } = useSaving()

const token = computed(() => route.query.token?.toString())
const password = ref('')
const confirmation = ref('')
const errors = ref<{ password: string | null; confirmation: string | null }>({
  password: null,
  confirmation: null,
})

watch([password, confirmation], () => (error.value = null))

const save = async (event: Event) => {
  errors.value = {
    password: validateNewPassword(password.value),
    confirmation: validatePasswordConfirmation(password.value, confirmation.value),
  }
  if (Object.values(errors.value).some(Boolean)) return focusInvalidField(event.target)

  const reset = () => authStore.resetPassword(token.value!, password.value)
  if (await run(reset, 'Mot de passe changé')) router.replace('/')
}
</script>

<template>
  <p v-if="!token" class="text-lg">
    Ce lien est incomplet&nbsp;: il faut ouvrir le lien reçu en entier.
  </p>
  <form v-else class="flex flex-col gap-5" @submit.prevent="save" novalidate>
    <p class="text-muted">Tous vos appareils seront déconnectés, sauf celui-ci.</p>
    <NewPasswordInput
      label="Nouveau mot de passe"
      v-model="password"
      :error="errors.password"
      @blur="errors.password = password ? validateNewPassword(password) : null"
    />
    <BaseInput
      label="Confirmer le nouveau mot de passe"
      type="password"
      v-model="confirmation"
      autocomplete="new-password"
      :icon="Lock"
      :error="errors.confirmation"
    />
    <FormError :message="error" />
    <BaseButton type="submit" size="lg" :loading="saving">Changer le mot de passe</BaseButton>
  </form>
</template>
