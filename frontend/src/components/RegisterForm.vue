<script setup lang="ts">
import { computed, ref } from 'vue'
import { AxiosError } from 'axios'
import { storeToRefs } from 'pinia'
import { useAuthStore } from '@/stores/authStore'
import { useUiStore } from '@/stores/uiStore'
import { useRouter } from 'vue-router'
import {
  PASSWORD_MIN_LENGTH,
  validateEmail,
  validatePassword,
  validatePasswordConfirmation,
} from '@/utils/validation'
import BaseButton from '@/components/BaseButton.vue'
import BaseInput from '@/components/BaseInput.vue'
import PasswordRule from '@/components/PasswordRule.vue'
import { Mail, Lock } from '@lucide/vue'

const authStore = useAuthStore()
const uiStore = useUiStore()
const router = useRouter()
const { isLoading } = storeToRefs(uiStore)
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
const isLongEnough = computed(() => password.value.length >= PASSWORD_MIN_LENGTH)
// Set by a blur or a submit, the rule then turns red until it is met
const isRefused = computed(() => !!errors.value.password && !isLongEnough.value)

const handleRegister = async () => {
  errors.value = { email: null, password: null, confirmPassword: null }
  errors.value.email = validateEmail(email.value)
  errors.value.password = validatePassword(password.value)
  errors.value.confirmPassword = validatePasswordConfirmation(password.value, confirmPassword.value)

  if (errors.value.email || errors.value.password || errors.value.confirmPassword) {
    uiStore.addToast('error', 'Veuillez corriger les erreurs dans le formulaire')
    return
  }

  uiStore.startLoading()
  try {
    await authStore.register(email.value, password.value)
    uiStore.addToast('success', 'Inscription réussie 🎉')
    router.push('/profile')
  } catch (e) {
    // The axios plugin already shows a toast when the server answered
    if (!(e as AxiosError).response) uiStore.addToast('error', 'Erreur lors de l’inscription')
  } finally {
    uiStore.stopLoading()
  }
}
</script>

<template>
  <form class="flex flex-col gap-5" @submit.prevent="handleRegister" novalidate>
    <BaseInput
      label="Email"
      type="email"
      v-model="email"
      placeholder="Entrez votre email"
      :icon="Mail"
      :error="errors.email"
      @blur="errors.email = validateEmail(email)"
    />

    <BaseInput
      label="Mot de passe"
      type="password"
      v-model="password"
      placeholder="Entrez votre mot de passe"
      :icon="Lock"
      :error="password ? null : errors.password"
      :invalid="isRefused"
      @blur="errors.password = validatePassword(password)"
    >
      <template #hint>
        <PasswordRule
          :label="`Au moins ${PASSWORD_MIN_LENGTH} caractères`"
          :met="isLongEnough"
          :started="!!password"
          :refused="isRefused"
        />
      </template>
    </BaseInput>

    <BaseInput
      label="Confirmer le mot de passe"
      type="password"
      v-model="confirmPassword"
      placeholder="Confirmez votre mot de passe"
      :icon="Lock"
      :error="errors.confirmPassword"
      @blur="errors.confirmPassword = validatePasswordConfirmation(password, confirmPassword)"
    />
    <BaseButton aria-label="Créer un compte" type="submit" size="lg" :loading="isLoading">
      S’inscrire
    </BaseButton>
  </form>
  <p class="text-muted mt-6">
    Déjà un compte ?
    <RouterLink to="/login" class="text-ink font-semibold underline underline-offset-4">
      Se connecter
    </RouterLink>
  </p>
</template>
