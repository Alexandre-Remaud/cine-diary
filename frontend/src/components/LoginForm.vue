<script setup lang="ts">
import { ref } from 'vue'
import { AxiosError } from 'axios'
import { storeToRefs } from 'pinia'
import { useAuthStore } from '@/stores/authStore'
import { useUiStore } from '@/stores/uiStore'
import { useRouter } from 'vue-router'
import { validateEmail, validateCurrentPassword } from '@/utils/validation'
import BaseButton from '@/components/BaseButton.vue'
import BaseInput from '@/components/BaseInput.vue'
import { Mail, Lock } from '@lucide/vue'

const router = useRouter()
const authStore = useAuthStore()
const uiStore = useUiStore()
const { isLoading } = storeToRefs(uiStore)
const email = ref('')
const password = ref('')
const errors = ref<{
  email: string | null
  password: string | null
}>({
  email: null,
  password: null,
})
const handleForm = async () => {
  errors.value = { email: null, password: null }
  errors.value.email = validateEmail(email.value)
  errors.value.password = validateCurrentPassword(password.value)

  if (errors.value.email || errors.value.password) {
    uiStore.addToast('error', 'Veuillez corriger les erreurs dans le formulaire')
    return
  }

  uiStore.startLoading()
  try {
    await authStore.login(email.value, password.value)
    uiStore.addToast('success', 'Connexion réussie 🎉')
    router.push('/')
  } catch (e) {
    // The axios plugin already shows a toast when the server answered
    if (!(e as AxiosError).response) uiStore.addToast('error', 'Erreur lors de la connexion')
  } finally {
    uiStore.stopLoading()
  }
}
</script>

<template>
  <form class="flex flex-col gap-5" @submit.prevent="handleForm" novalidate>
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
      :error="errors.password"
      @blur="errors.password = validateCurrentPassword(password)"
    />

    <BaseButton aria-label="Se connecter" type="submit" size="lg" :loading="isLoading">
      Se connecter
    </BaseButton>
  </form>
  <p class="text-muted mt-6">
    Pas encore inscrit ?
    <RouterLink to="/register" class="text-ink font-semibold underline underline-offset-4">
      S’inscrire
    </RouterLink>
  </p>
</template>
