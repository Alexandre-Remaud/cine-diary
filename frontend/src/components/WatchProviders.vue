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
  <section
    class="bg-surface/85 max-w-full rounded-xl px-4 py-3 backdrop-blur-sm"
    aria-labelledby="watch-providers"
  >
    <div class="flex flex-wrap items-baseline gap-x-3 text-[0.9375rem]">
      <h2 id="watch-providers" class="font-semibold">Où regarder</h2>
      <!-- TMDB requires JustWatch to be named with these data -->
      <p v-if="providers" class="text-muted">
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
      <p v-else class="text-muted">Aucune plateforme connue en France.</p>
    </div>
    <div v-if="groups.length" class="mt-2 flex flex-wrap gap-x-8 gap-y-3">
      <div v-for="group in groups" :key="group.label">
        <h3 class="text-muted text-sm">{{ group.label }}</h3>
        <ul class="mt-1 flex flex-wrap gap-1.5">
          <li v-for="provider in group.providers" :key="provider.id">
            <img
              :src="imageUrl(provider.logoPath, 'w92')"
              :alt="provider.name"
              :title="provider.name"
              class="bg-raised size-9 rounded-md"
              loading="lazy"
            />
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>
