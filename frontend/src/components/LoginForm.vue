<script setup lang="ts">
import { ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useAuthStore } from '@/stores/authStore'
import { useUiStore } from '@/stores/uiStore'
import { useRoute, useRouter } from 'vue-router'
import { validateEmail, validateCurrentPassword } from '@/utils/validation'
import BaseButton from '@/components/BaseButton.vue'
import BaseInput from '@/components/BaseInput.vue'
import FormError from '@/components/FormError.vue'
import { formErrorMessage } from '@/plugins/axios'
import { focusInvalidField } from '@/utils/focusInvalidField'
import { getRedirect } from '@/utils/loginRedirect'
import { Mail, Lock } from '@lucide/vue'

const route = useRoute()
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
const formError = ref<string | null>(null)
// Stays until the user changes what was refused
watch([email, password], () => (formError.value = null))

const handleForm = async (event: Event) => {
  formError.value = null
  errors.value = { email: null, password: null }
  errors.value.email = validateEmail(email.value)
  errors.value.password = validateCurrentPassword(password.value)

  if (errors.value.email || errors.value.password) {
    return focusInvalidField(event.target)
  }

  uiStore.startLoading()
  try {
    await authStore.login(email.value, password.value)
    uiStore.addToast('success', 'Connexion réussie 🎉')
    router.push(getRedirect(route.query) ?? '/')
  } catch (e) {
    formError.value = formErrorMessage(e)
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
      autocomplete="username"
      :icon="Mail"
      :error="errors.email"
      @blur="errors.email = validateEmail(email)"
    />
    <BaseInput
      label="Mot de passe"
      type="password"
      v-model="password"
      placeholder="Entrez votre mot de passe"
      autocomplete="current-password"
      :icon="Lock"
      :error="errors.password"
      @blur="errors.password = validateCurrentPassword(password)"
    />

    <FormError :message="formError" />
    <BaseButton aria-label="Se connecter" type="submit" size="lg" :loading="isLoading">
      Se connecter
    </BaseButton>
  </form>
  <p class="text-muted mt-6">
    <RouterLink
      v-if="authStore.mailAvailable"
      to="/forgot-password"
      class="text-ink font-semibold underline underline-offset-4"
    >
      Mot de passe oublié&nbsp;?
    </RouterLink>
    <template v-else>
      Mot de passe oublié&nbsp;? Demandez un lien à la personne qui vous a invité.
    </template>
  </p>
  <p v-if="authStore.registrationOpen" class="text-muted mt-6">
    Pas encore inscrit&nbsp;?
    <RouterLink
      :to="{ path: '/register', query: $route.query }"
      class="text-ink font-semibold underline underline-offset-4"
    >
      S’inscrire
    </RouterLink>
  </p>
</template>
