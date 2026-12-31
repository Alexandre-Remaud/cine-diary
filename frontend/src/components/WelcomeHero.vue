<script setup lang="ts">
import BaseButton from '@/components/BaseButton.vue'
import { useAuthStore } from '@/stores/authStore'

const authStore = useAuthStore()
</script>

<template>
  <section
    class="gutter spotlight flex flex-1 items-center justify-between gap-12 overflow-hidden py-16"
  >
    <div>
      <h1 class="title max-w-3xl text-6xl md:text-8xl">Votre journal de cinéma</h1>
      <p class="mt-5 max-w-xl text-lg md:text-xl">
        Notez les films et les séries que vous regardez, reprenez vos épisodes là où vous en étiez
        et gardez une liste de ce qu’il vous reste à voir.
      </p>
      <div class="mt-8 flex flex-wrap gap-3">
        <BaseButton v-if="authStore.registrationOpen" to="/register" size="lg">
          Créer un compte
        </BaseButton>
        <BaseButton
          to="/login"
          :variant="authStore.registrationOpen ? 'ghost' : undefined"
          size="lg"
        >
          Se connecter
        </BaseButton>
      </div>
    </div>
    <img src="/favicon.svg?v=2" alt="" class="hidden w-96 shrink -rotate-12 lg:block" />
  </section>
</template>
