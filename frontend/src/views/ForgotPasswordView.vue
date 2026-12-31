<script setup lang="ts">
import { RouterLink } from 'vue-router'
import AuthLayout from '@/components/AuthLayout.vue'
import EmailLinkForm from '@/components/EmailLinkForm.vue'
import { useAuthStore } from '@/stores/authStore'

const authStore = useAuthStore()
</script>

<template>
  <AuthLayout title="Mot de passe oublié">
    <EmailLinkForm v-if="authStore.mailAvailable" path="forgot-password">
      Recevez un lien pour en choisir un nouveau.
    </EmailLinkForm>
    <p v-else class="text-lg">Demandez un lien à la personne qui vous a invité.</p>
    <p class="text-muted mt-6">
      <RouterLink to="/login" class="text-ink font-semibold underline underline-offset-4">
        Retour à la connexion
      </RouterLink>
    </p>
  </AuthLayout>
</template>
