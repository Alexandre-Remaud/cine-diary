<script setup lang="ts">
import { computed } from 'vue'
import type { TmdbWatchProviders } from '@shared/types/tmdb.d.ts'
import { imageUrl } from '@/utils/media'

const props = defineProps<{
  providers: TmdbWatchProviders | null
}>()

// A popular title is often on a dozen platforms: the others are one click away
const MAX_SHOWN = 4

// Those with a subscription or for free first. Some also rent or sell: they are named once.
const platforms = computed(() => {
  const { stream = [], paid = [] } = props.providers ?? {}
  const streamIds = new Set(stream.map(({ id }) => id))
  return [
    ...stream.map((provider) => ({ ...provider, offer: 'abonnement ou gratuit' })),
    ...paid
      .filter(({ id }) => !streamIds.has(id))
      .map((provider) => ({ ...provider, offer: 'location ou achat' })),
  ].map(({ name, offer, ...provider }) => ({ ...provider, label: `${name} (${offer})` }))
})
// A single one left out would take as much room as its count
const shown = computed(() =>
  platforms.value.length > MAX_SHOWN + 1 ? platforms.value.slice(0, MAX_SHOWN) : platforms.value,
)
const others = computed(() => platforms.value.slice(shown.value.length))
</script>

<template>
  <section class="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm" aria-label="Où regarder">
    <p v-if="!providers" class="text-muted">Aucune plateforme connue en France</p>
    <template v-else>
      <ul class="flex items-center gap-1.5">
        <li v-for="platform in shown" :key="platform.id">
          <img
            :src="imageUrl(platform.logoPath, 'w92')"
            :alt="platform.label"
            :title="platform.label"
            class="bg-raised size-7 rounded-md"
            loading="lazy"
          />
        </li>
      </ul>
      <!-- TMDB requires JustWatch to be named with these data -->
      <a
        :href="providers.link"
        target="_blank"
        rel="noopener noreferrer"
        class="text-ink/85 hover:text-ink relative transition-colors after:absolute after:-inset-2.5 hover:underline"
        :title="others.map(({ label }) => label).join('\n') || 'Voir les offres'"
      >
        <span v-if="others.length" class="text-ink mr-1.5 font-semibold">+{{ others.length }}</span
        >via JustWatch<span class="sr-only">, voir les offres</span>
      </a>
    </template>
  </section>
</template>
