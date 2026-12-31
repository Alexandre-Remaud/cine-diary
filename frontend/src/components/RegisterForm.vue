<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useAuthStore } from '@/stores/authStore'
import { useUiStore } from '@/stores/uiStore'
import { useRoute, useRouter } from 'vue-router'
import {
  validateEmail,
  validateNewPassword,
  validatePasswordConfirmation,
} from '@/utils/validation'
import BaseButton from '@/components/BaseButton.vue'
import BaseInput from '@/components/BaseInput.vue'
import FormError from '@/components/FormError.vue'
import { formErrorMessage } from '@/plugins/axios'
import { focusInvalidField } from '@/utils/focusInvalidField'
import { getRedirect } from '@/utils/loginRedirect'
import NewPasswordInput from '@/components/NewPasswordInput.vue'
import { Mail, Lock } from '@lucide/vue'

const authStore = useAuthStore()
const uiStore = useUiStore()
const route = useRoute()
const router = useRouter()
const { isLoading } = storeToRefs(uiStore)
const invitation = computed(() => route.query.invitation?.toString())
const email = ref('')
const password = ref('')
const confirmPassword = ref('')
const errors = ref<{
  email: string | null
  password: string | null
  confirmPassword: string | null
}>({
  email: null,
  password: null,
  confirmPassword: null,
})
const formError = ref<string | null>(null)
// Stays until the user changes what was refused
watch([email, password, confirmPassword], () => (formError.value = null))

const handleRegister = async (event: Event) => {
  formError.value = null
  errors.value = { email: null, password: null, confirmPassword: null }
  errors.value.email = validateEmail(email.value)
  errors.value.password = validateNewPassword(password.value)
  errors.value.confirmPassword = validatePasswordConfirmation(password.value, confirmPassword.value)

  if (errors.value.email || errors.value.password || errors.value.confirmPassword) {
    return focusInvalidField(event.target)
  }

  uiStore.startLoading()
  try {
    await authStore.register(email.value, password.value, invitation.value)
    uiStore.addToast('success', 'Inscription réussie 🎉')
    router.push(getRedirect(route.query) ?? '/')
  } catch (e) {
    formError.value = formErrorMessage(e)
  } finally {
    uiStore.stopLoading()
  }
}
</script>

<template>
  <p v-if="!authStore.registrationOpen && !invitation" class="text-lg">
    Les inscriptions se font sur invitation&nbsp;: il faut ouvrir le lien reçu.
  </p>
  <form v-else class="flex flex-col gap-5" @submit.prevent="handleRegister" novalidate>
    <BaseInput
      label="Email"
      type="email"
      v-model="email"
      placeholder="Entrez votre email"
      autocomplete="username"
      :icon="Mail"
      :error="errors.email"
      @blur="errors.email = validateEmail(email)"
    />

    <NewPasswordInput
      label="Mot de passe"
      v-model="password"
      placeholder="Entrez votre mot de passe"
      :error="errors.password"
      @blur="errors.password = validateNewPassword(password)"
    />

    <BaseInput
      label="Confirmer le mot de passe"
      type="password"
      v-model="confirmPassword"
      placeholder="Confirmez votre mot de passe"
      autocomplete="new-password"
      :icon="Lock"
      :error="errors.confirmPassword"
      @blur="errors.confirmPassword = validatePasswordConfirmation(password, confirmPassword)"
    />
    <FormError :message="formError" />
    <BaseButton aria-label="Créer un compte" type="submit" size="lg" :loading="isLoading">
      S’inscrire
    </BaseButton>
  </form>
  <p class="text-muted mt-6">
    Déjà un compte&nbsp;?
    <RouterLink
      :to="{ path: '/login', query: $route.query }"
      class="text-ink font-semibold underline underline-offset-4"
    >
      Se connecter
    </RouterLink>
  </p>
</template>
