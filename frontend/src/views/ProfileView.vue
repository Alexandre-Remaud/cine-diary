<script setup lang="ts">
import { onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import BaseButton from '@/components/BaseButton.vue'
import DeleteAccountForm from '@/components/DeleteAccountForm.vue'
import DiaryFigures from '@/components/DiaryFigures.vue'
import InviteForm from '@/components/InviteForm.vue'
import LoadState from '@/components/LoadState.vue'
import NicknameForm from '@/components/NicknameForm.vue'
import PasswordForm from '@/components/PasswordForm.vue'
import { useLogout } from '@/composables/useLogout'
import { useAuthStore } from '@/stores/authStore'
import { useDiaryStore } from '@/stores/diaryStore'
import { ChartColumn, FileUp, LogOut, Users } from '@lucide/vue'

const authStore = useAuthStore()
const diaryStore = useDiaryStore()
const { entries } = storeToRefs(diaryStore)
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
      <LoadState :store="diaryStore">
        <template #empty>
          <p class="text-muted mt-6 max-w-prose text-lg">
            Rien pour l’instant. Ils se rempliront avec votre journal.
          </p>
        </template>
        <DiaryFigures :entries="entries" class="mt-6" />
      </LoadState>
    </section>

    <div class="mt-14 flex flex-wrap items-center justify-between gap-3">
      <h2 class="title text-4xl">Mon compte</h2>
      <BaseButton v-if="authStore.user?.isAdmin" to="/comptes" variant="secondary" :icon="Users">
        Tous les comptes
      </BaseButton>
    </div>
    <div class="mt-6 grid items-start gap-6 lg:grid-cols-2">
      <section class="bg-surface rounded-xl p-5 md:p-7">
        <h3 class="title mb-3 text-3xl">Pseudo</h3>
        <NicknameForm />
      </section>
      <section class="bg-surface rounded-xl p-5 md:p-7 lg:row-span-2">
        <h3 class="title mb-3 text-3xl">Mot de passe</h3>
        <PasswordForm />
      </section>
      <section v-if="authStore.user?.isAdmin" class="bg-surface rounded-xl p-5 md:p-7">
        <h3 class="title mb-3 text-3xl">Inviter quelqu’un</h3>
        <InviteForm />
      </section>
      <section class="bg-surface flex flex-col items-start rounded-xl p-5 md:p-7">
        <h3 class="title mb-3 text-3xl">Importer</h3>
        <p class="text-muted mb-5">Ce que vous avez déjà noté sur Letterboxd ou Trakt.</p>
        <BaseButton to="/importer" variant="secondary" :icon="FileUp">
          Importer mon historique
        </BaseButton>
      </section>
      <section class="bg-surface rounded-xl p-5 md:p-7">
        <h3 class="title mb-3 text-3xl">Supprimer le compte</h3>
        <DeleteAccountForm />
      </section>
    </div>
  </div>
</template>
