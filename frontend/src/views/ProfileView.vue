<script setup lang="ts">
import { onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import BaseButton from '@/components/BaseButton.vue'
import DeleteAccountForm from '@/components/DeleteAccountForm.vue'
import DiaryFigures from '@/components/DiaryFigures.vue'
import NicknameForm from '@/components/NicknameForm.vue'
import PasswordForm from '@/components/PasswordForm.vue'
import { useLogout } from '@/composables/useLogout'
import { useAuthStore } from '@/stores/authStore'
import { useDiaryStore } from '@/stores/diaryStore'
import { ChartColumn, LogOut } from '@lucide/vue'

const authStore = useAuthStore()
const diaryStore = useDiaryStore()
const { entries, loading, error } = storeToRefs(diaryStore)
const logout = useLogout()

onMounted(() => diaryStore.load())
</script>

<template>
  <div class="gutter flex flex-1 flex-col pt-10 pb-8 md:pt-14">
    <h1 class="title text-7xl break-words md:text-9xl">
      {{ authStore.user?.nickname ?? 'Profil' }}
    </h1>
    <p class="text-muted mt-4 text-lg break-words">{{ authStore.user?.email }}</p>
    <!-- The top bar has it on larger screens -->
    <BaseButton variant="ghost" :icon="LogOut" class="mt-6 self-start md:hidden" @click="logout">
      Déconnexion
    </BaseButton>

    <section class="mt-12">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h2 class="title text-4xl">Mes chiffres</h2>
        <BaseButton
          v-if="entries.length"
          to="/journal/bilan"
          variant="secondary"
          :icon="ChartColumn"
        >
          Voir le bilan
        </BaseButton>
      </div>
      <p v-if="loading && !entries.length" class="text-muted mt-6 animate-pulse">Chargement...</p>
      <p v-else-if="error" class="text-danger mt-6">{{ error }}</p>
      <p v-else-if="!entries.length" class="text-muted mt-6 max-w-prose text-lg">
        Rien pour l’instant. Ils se rempliront avec votre journal.
      </p>
      <DiaryFigures v-else :entries="entries" class="mt-6" />
    </section>

    <h2 class="title mt-14 text-4xl">Mon compte</h2>
    <div class="mt-6 grid items-start gap-6 lg:grid-cols-2">
      <section class="bg-surface rounded-xl p-5 md:p-7">
        <h3 class="title mb-3 text-3xl">Pseudo</h3>
        <NicknameForm />
      </section>
      <section class="bg-surface rounded-xl p-5 md:p-7 lg:row-span-2">
        <h3 class="title mb-3 text-3xl">Mot de passe</h3>
        <PasswordForm />
      </section>
      <section class="bg-surface rounded-xl p-5 md:p-7">
        <h3 class="title mb-3 text-3xl">Supprimer le compte</h3>
        <DeleteAccountForm />
      </section>
    </div>
  </div>
</template>
