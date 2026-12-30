<script setup lang="ts">
import BaseButton from '@/components/BaseButton.vue'
</script>

<template>
  <div class="gutter flex flex-1 flex-col items-center justify-center py-16 text-center">
    <h1 class="title text-accent text-[clamp(10rem,30vw,20rem)]">404</h1>
    <p class="mt-2 mb-8 text-xl">Oups, cette page n’existe pas.</p>
    <BaseButton to="/">Retour à l’accueil</BaseButton>
  </div>
</template>
