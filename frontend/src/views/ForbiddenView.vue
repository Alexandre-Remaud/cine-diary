<script setup lang="ts">
import BaseButton from '@/components/BaseButton.vue'
</script>

<template>
  <div class="gutter flex flex-1 flex-col items-center justify-center py-16 text-center">
    <h1 class="title text-accent text-[clamp(10rem,30vw,20rem)]">403</h1>
    <p class="mt-2 mb-8 text-xl">Accès refusé. Vous n’avez pas les droits pour voir cette page.</p>
    <BaseButton to="/">Retour à l’accueil</BaseButton>
  </div>
</template>
