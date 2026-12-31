<script setup lang="ts">
import { RouterLink } from 'vue-router'
import tmdbLogo from '@/assets/tmdb.svg'

const year = new Date().getFullYear()
</script>

<template>
  <footer class="gutter text-muted mt-auto flex flex-col gap-4 py-8 text-sm">
    <!-- The terms of TMDB require this logo and this exact notice -->
    <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
      <a href="https://www.themoviedb.org">
        <img :src="tmdbLogo" alt="The Movie Database (TMDB)" class="h-3 w-auto" />
      </a>
      <p lang="en">
        This application uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise
        approved by TMDB.
      </p>
    </div>
    <p>
      © {{ year }} CineDiary — Tous droits réservés.
      <RouterLink to="/donnees-personnelles" class="hover:text-ink underline underline-offset-4">
        Données personnelles
      </RouterLink>
    </p>
  </footer>
</template>
