<script setup lang="ts">
import { computed } from 'vue'
import type { TmdbWatchProviders } from '@shared/types/tmdb.d.ts'
import { imageUrl } from '@/utils/media'

const props = defineProps<{
  providers: TmdbWatchProviders | null
}>()

// The places to rent or buy are often a dozen: the others are one click away
const MAX_PAID = 5

const groups = computed(() => {
  const { stream = [], paid = [] } = props.providers ?? {}
  // A single one left out would take as much room as its count
  const shown = paid.length > MAX_PAID + 1 ? paid.slice(0, MAX_PAID) : paid
  return [
    { label: 'Streaming', title: 'Abonnement ou gratuit', providers: stream, others: [] },
    { label: 'Location, achat', providers: shown, others: paid.slice(shown.length) },
  ].filter(({ providers }) => providers.length)
})
</script>

<template>
  <section
    class="bg-surface/85 flex min-h-11 max-w-full flex-wrap items-center gap-x-5 gap-y-2 rounded-xl px-4 py-1.5 backdrop-blur-sm"
    aria-labelledby="watch-providers"
  >
    <div class="flex flex-wrap items-baseline gap-x-2 text-[0.9375rem]">
      <h2 id="watch-providers" class="font-semibold">Où regarder</h2>
      <!-- TMDB requires JustWatch to be named with these data -->
      <a
        v-if="providers"
        :href="providers.link"
        target="_blank"
        rel="noopener noreferrer"
        class="text-muted hover:text-ink text-sm transition-colors hover:underline"
        title="Voir les offres"
      >
        via JustWatch<span class="sr-only">, voir les offres</span>
      </a>
      <p v-else class="text-muted">Aucune plateforme connue en France.</p>
    </div>
    <div v-for="group in groups" :key="group.label" class="flex items-center gap-2">
      <h3 class="text-muted text-sm" :title="group.title">{{ group.label }}</h3>
      <ul class="flex flex-wrap items-center gap-1">
        <li v-for="provider in group.providers" :key="provider.id">
          <img
            :src="imageUrl(provider.logoPath, 'w92')"
            :alt="provider.name"
            :title="provider.name"
            class="bg-raised size-7 rounded-md"
            loading="lazy"
          />
        </li>
        <li v-if="group.others.length">
          <a
            :href="providers?.link"
            target="_blank"
            rel="noopener noreferrer"
            class="bg-raised hover:bg-line flex h-7 items-center rounded-md px-1.5 text-sm font-semibold transition-colors"
            :title="group.others.map(({ name }) => name).join(', ')"
            :aria-label="`${group.others.length} autres plateformes`"
          >
            +{{ group.others.length }}
          </a>
        </li>
      </ul>
    </div>
  </section>
</template>
