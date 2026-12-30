<script setup lang="ts">
import { computed } from 'vue'
import type { TmdbWatchProviders } from '@shared/types/tmdb.d.ts'
import { imageUrl } from '@/utils/media'

const props = defineProps<{
  providers: TmdbWatchProviders | null
}>()

const groups = computed(() =>
  [
    { label: 'Abonnement ou gratuit', providers: props.providers?.stream ?? [] },
    { label: 'Location ou achat', providers: props.providers?.paid ?? [] },
  ].filter(({ providers }) => providers.length),
)
</script>

<template>
  <section class="mt-8" aria-labelledby="watch-providers">
    <h2 id="watch-providers" class="title text-3xl">Où regarder</h2>
    <template v-if="providers">
      <div v-for="group in groups" :key="group.label" class="mt-3">
        <h3 class="text-muted text-[0.9375rem]">{{ group.label }}</h3>
        <ul class="mt-2 flex flex-wrap gap-2">
          <li v-for="provider in group.providers" :key="provider.id">
            <img
              :src="imageUrl(provider.logoPath, 'w92')"
              :alt="provider.name"
              :title="provider.name"
              class="bg-raised size-11 rounded-lg"
              loading="lazy"
            />
          </li>
        </ul>
      </div>
      <!-- TMDB requires JustWatch to be named with these data -->
      <p class="text-muted mt-3 text-sm">
        En France, d’après JustWatch ·
        <a
          :href="providers.link"
          target="_blank"
          rel="noopener noreferrer"
          class="text-accent font-semibold hover:underline"
        >
          Voir les offres
        </a>
      </p>
    </template>
    <p v-else class="text-muted mt-2">Aucune plateforme connue en France pour ce titre.</p>
  </section>
</template>
