<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import BaseButton from '@/components/BaseButton.vue'
import BaseInput from '@/components/BaseInput.vue'
import FormError from '@/components/FormError.vue'
import { useSaving } from '@/composables/useSaving'
import { useAuthStore } from '@/stores/authStore'
import { User } from '@lucide/vue'

const authStore = useAuthStore()
const { saving, error, run } = useSaving()

const saved = computed(() => authStore.user?.nickname ?? '')
const nickname = ref(saved.value)
const isUnchanged = computed(() => nickname.value.trim() === saved.value)

watch(nickname, () => (error.value = null))

const save = async () => {
  if (isUnchanged.value) return
  const message = nickname.value.trim() ? 'Pseudo enregistré' : 'Pseudo retiré'
  if (await run(() => authStore.setNickname(nickname.value), message)) nickname.value = saved.value
}
</script>

<template>
  <form class="flex flex-col items-start gap-5" @submit.prevent="save" novalidate>
    <p class="text-muted">Affiché dans le menu à la place de votre email.</p>
    <BaseInput
      label="Pseudo"
      v-model="nickname"
      placeholder="Aucun pseudo"
      autocomplete="nickname"
      :maxlength="30"
      :icon="User"
      class="w-full"
    />
    <FormError :message="error" />
    <BaseButton type="submit" :loading="saving" :disabled="isUnchanged">Enregistrer</BaseButton>
  </form>
</template>
