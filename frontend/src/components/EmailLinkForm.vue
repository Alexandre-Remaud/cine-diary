<script setup lang="ts">
import { ref, watch } from 'vue'
import BaseButton from '@/components/BaseButton.vue'
import BaseInput from '@/components/BaseInput.vue'
import FormError from '@/components/FormError.vue'
import { formErrorMessage } from '@/plugins/axios'
import { useAuthStore } from '@/stores/authStore'
import { focusInvalidField } from '@/utils/focusInvalidField'
import { validateEmail } from '@/utils/validation'
import { Mail } from '@lucide/vue'

const props = defineProps<{
  path: 'signup' | 'forgot-password'
}>()

const authStore = useAuthStore()
const email = ref('')
const emailError = ref<string | null>(null)
const formError = ref<string | null>(null)
const sending = ref(false)
const sentTo = ref<string | null>(null)

watch(email, () => (formError.value = null))

const send = async (event: Event) => {
  emailError.value = validateEmail(email.value)
  if (emailError.value) return focusInvalidField(event.target)

  sending.value = true
  formError.value = null
  try {
    await authStore.requestLink(props.path, email.value)
    sentTo.value = email.value
  } catch (e) {
    formError.value = formErrorMessage(e)
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <div v-if="sentTo" role="status" class="flex flex-col items-start gap-5">
    <p class="text-lg">
      <!-- Without an account, nobody is told that there is none -->
      <template v-if="path === 'forgot-password'">Si un compte existe pour </template>
      <template v-else>Un e-mail part vers </template>
      <strong class="break-all">{{ sentTo }}</strong
      ><template v-if="path === 'forgot-password'">, un e-mail vient de partir</template>. Ouvrez
      son lien dans les 24&nbsp;heures.
    </p>
    <p class="text-muted">Rien reçu&nbsp;? Regardez dans les indésirables.</p>
    <BaseButton variant="ghost" @click="sentTo = null">Recommencer</BaseButton>
  </div>
  <form v-else class="flex flex-col gap-5" @submit.prevent="send" novalidate>
    <p class="text-muted"><slot /></p>
    <BaseInput
      label="Email"
      type="email"
      v-model="email"
      placeholder="Entrez votre email"
      autocomplete="username"
      :icon="Mail"
      :error="emailError"
    />
    <FormError :message="formError" />
    <BaseButton type="submit" size="lg" :loading="sending">
      Recevoir le lien
      <template #loading>Envoi...</template>
    </BaseButton>
  </form>
</template>
