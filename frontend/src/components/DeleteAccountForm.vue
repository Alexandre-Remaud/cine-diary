<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import BaseButton from '@/components/BaseButton.vue'
import BaseInput from '@/components/BaseInput.vue'
import FormError from '@/components/FormError.vue'
import { useSaving } from '@/composables/useSaving'
import { useAuthStore } from '@/stores/authStore'
import { useDiaryStore } from '@/stores/diaryStore'
import { useProgressStore } from '@/stores/progressStore'
import { useWatchlistStore } from '@/stores/watchlistStore'
import { focusInvalidField } from '@/utils/focusInvalidField'
import { Lock, Trash2 } from '@lucide/vue'

const router = useRouter()
const authStore = useAuthStore()
const diaryStore = useDiaryStore()
const progressStore = useProgressStore()
const watchlistStore = useWatchlistStore()
const { saving, error: requestError, run } = useSaving()

const isConfirming = ref(false)
const password = ref('')
const error = ref<string | null>(null)

const cancel = () => {
  isConfirming.value = false
  password.value = ''
  error.value = null
  requestError.value = null
}

watch(password, () => (requestError.value = null))

const deleteAccount = async (event: Event) => {
  error.value = password.value ? null : 'Veuillez saisir votre mot de passe'
  if (error.value) return focusInvalidField(event.target)
  if (!(await run(() => authStore.deleteAccount(password.value), 'Compte supprimé'))) return
  // The next account created may get the same id, and would briefly see these entries
  diaryStore.$reset()
  progressStore.$reset()
  watchlistStore.$reset()
  router.push('/')
}
</script>

<template>
  <div class="flex flex-col items-start gap-5">
    <p class="text-muted max-w-prose">
      Votre compte, votre journal, vos notes, votre liste à voir et vos séries en cours seront
      effacés. C’est définitif.
    </p>
    <BaseButton v-if="!isConfirming" variant="ghost" :icon="Trash2" @click="isConfirming = true">
      Supprimer mon compte
    </BaseButton>
    <form
      v-else
      class="flex w-full max-w-md flex-col items-start gap-5"
      @submit.prevent="deleteAccount"
      novalidate
    >
      <BaseInput
        label="Votre mot de passe, pour confirmer"
        type="password"
        v-model="password"
        autocomplete="current-password"
        :icon="Lock"
        :error="error"
        class="w-full"
      />
      <FormError :message="requestError" />
      <div class="flex flex-wrap gap-3">
        <BaseButton type="submit" variant="danger" :loading="saving">
          Supprimer définitivement
        </BaseButton>
        <BaseButton variant="text" :disabled="saving" @click="cancel">Annuler</BaseButton>
      </div>
    </form>
  </div>
</template>
