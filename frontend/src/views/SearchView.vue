<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import type { TmdbSearchType } from '@shared/types/tmdb.d.ts'
import BaseButton from '@/components/BaseButton.vue'
import MediaCard from '@/components/MediaCard.vue'
import { useSearchStore } from '@/stores/searchStore'
import { getMediaKey } from '@/utils/media'
import { Search } from 'lucide-vue-next'

const TYPES: { value: TmdbSearchType; label: string }[] = [
  { value: 'all', label: 'Tout' },
  { value: 'movie', label: 'Films' },
  { value: 'tv', label: 'Séries' },
]
const TYPING_PAUSE_MS = 300

const route = useRoute()
const router = useRouter()
const searchStore = useSearchStore()
const { results, page, loading, error, hasMore } = storeToRefs(searchStore)

// The URL holds the search, so that it survives a reload, a shared link and the back button
const query = computed(() => String(route.query.q ?? '').trim())
const type = computed(() => TYPES.find(({ value }) => value === route.query.type)?.value ?? 'all')

const input = ref<HTMLInputElement | null>(null)
const text = ref(query.value)
let typingTimer: ReturnType<typeof setTimeout> | undefined
let sentQuery = query.value

const updateUrl = (newType: TmdbSearchType = type.value) => {
  clearTimeout(typingTimer)
  sentQuery = text.value.trim()
  return router.replace({
    name: 'Search',
    query: {
      ...(sentQuery && { q: sentQuery }),
      ...(newType !== 'all' && { type: newType }),
    },
  })
}

const onType = () => {
  clearTimeout(typingTimer)
  typingTimer = setTimeout(updateUrl, TYPING_PAUSE_MS)
}

const onSubmit = () => {
  updateUrl()
  // Closes the keyboard of a phone, which hides the results
  input.value?.blur()
}

watch(
  [query, type],
  () => {
    // Changed by a link and not by the field, whose text may already be ahead of the URL
    if (query.value !== sentQuery) text.value = sentQuery = query.value
    searchStore.search(query.value, type.value)
  },
  { immediate: true },
)

onMounted(() => {
  if (!query.value) input.value?.focus()
})
onBeforeUnmount(() => clearTimeout(typingTimer))
</script>

<template>
  <div class="gutter flex flex-1 flex-col pt-10 pb-8 md:pt-14">
    <h1 class="title text-7xl md:text-9xl">Recherche</h1>

    <form role="search" class="mt-6 flex max-w-3xl flex-col gap-4" @submit.prevent="onSubmit">
      <div class="relative">
        <Search
          class="text-muted pointer-events-none absolute top-1/2 left-5 size-6 -translate-y-1/2"
        />
        <input
          ref="input"
          v-model="text"
          type="search"
          enterkeyhint="search"
          autocomplete="off"
          maxlength="200"
          placeholder="Titre d’un film ou d’une série"
          aria-label="Titre d’un film ou d’une série"
          class="bg-surface border-line hover:border-muted placeholder:text-muted/70 min-h-14 w-full rounded-full border pr-5 pl-14 text-xl transition-colors"
          @input="onType"
        />
      </div>
      <fieldset class="flex flex-wrap gap-2">
        <legend class="sr-only">Type</legend>
        <label
          v-for="{ value, label } in TYPES"
          :key="value"
          class="bg-raised hover:bg-line has-checked:bg-ink has-checked:text-ground has-focus-visible:outline-accent inline-flex min-h-11 cursor-pointer items-center rounded-full px-5 font-semibold transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2"
        >
          <input
            type="radio"
            name="type"
            :value="value"
            :checked="type === value"
            class="sr-only"
            @change="updateUrl(value)"
          />
          {{ label }}
        </label>
      </fieldset>
    </form>

    <p class="sr-only" role="status">{{ loading ? 'Recherche en cours' : '' }}</p>

    <ul
      v-if="results.length || loading"
      class="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 transition-opacity sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 lg:gap-x-5 xl:grid-cols-6"
      :class="{ 'opacity-50': loading && !page }"
      :aria-busy="loading"
    >
      <template v-if="results.length">
        <li v-for="media in results" :key="getMediaKey(media)" class="min-w-0">
          <MediaCard :media="media" show-type />
        </li>
      </template>
      <template v-else>
        <li v-for="n in 12" :key="n" aria-hidden="true">
          <div class="bg-surface aspect-2/3 animate-pulse rounded-md"></div>
        </li>
      </template>
    </ul>

    <p v-if="error" role="alert" class="text-danger mt-10">{{ error }}</p>
    <p v-else-if="!query" class="text-muted mt-10 max-w-prose text-lg">
      Tapez un titre, en français ou dans sa langue d’origine.
    </p>
    <p
      v-else-if="!loading && !results.length && !hasMore"
      role="status"
      class="text-muted mt-10 max-w-prose text-lg break-words"
    >
      Aucun résultat pour « {{ query }} ». Vérifiez l’orthographe ou essayez le titre d’origine.
    </p>

    <BaseButton
      v-if="query && (hasMore || error)"
      variant="secondary"
      class="mt-10 self-center"
      :loading="loading"
      @click="searchStore.loadNextPage()"
    >
      {{ error ? 'Réessayer' : 'Voir plus' }}
    </BaseButton>
  </div>
</template>
