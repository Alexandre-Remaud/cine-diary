<script setup lang="ts">
import { computed, ref } from 'vue'
import { Check, LoaderCircle, Search } from '@lucide/vue'
import FilterMenu from '@/components/FilterMenu.vue'
import { useOriginStore } from '@/stores/originStore'
import {
  COMMON_COUNTRIES,
  COUNTRIES,
  getOriginName,
  ORIGIN_GROUPS,
  searchCountries,
  type Country,
} from '@/utils/origins'

defineProps<{
  // The page is loading the titles of the choice
  updating: boolean
}>()

const MAX_NAMES = 2

const originStore = useOriginStore()
const search = ref('')

const text = computed(() => {
  const names = originStore.origins.map(getOriginName)
  if (!names.length) return 'Tous les pays'
  const others = names.length - MAX_NAMES
  return names.slice(0, MAX_NAMES).join(', ') + (others > 0 ? ` +${others}` : '')
})

// The chosen countries come first, but only from the next opening or search: a list that moves
// under the pointer would lead to wrong clicks
const suggestions = ref<Country[]>([])
const refreshSuggestions = () => {
  const chosen = COUNTRIES.filter(({ code }) => originStore.origins.includes(code))
  suggestions.value = [...new Set([...chosen, ...COMMON_COUNTRIES])]
}
const onOpen = () => {
  search.value = ''
  refreshSuggestions()
}
const onSearch = () => {
  if (!search.value.trim()) refreshSuggestions()
}

const countries = computed(() =>
  search.value.trim() ? searchCountries(search.value) : suggestions.value,
)

const optionClass =
  'has-focus-visible:outline-accent hover:bg-raised flex min-h-11 cursor-pointer gap-3 rounded-md px-3 py-2 transition-colors has-focus-visible:outline-2 has-focus-visible:-outline-offset-2'
const boxClass = 'accent-accent size-5 shrink-0 cursor-pointer outline-none'
</script>

<template>
  <FilterMenu
    label="Origine"
    :text="text"
    :active="!!originStore.origins.length"
    panel-class="md:w-100"
    @open="onOpen"
  >
    <!-- At the top: on a phone, the bottom of the menu can be off the screen -->
    <p
      role="status"
      class="text-muted flex items-center gap-2 px-3 pt-1 pb-2 text-[0.9375rem] leading-tight"
    >
      <LoaderCircle v-if="updating" class="text-accent size-4 shrink-0 animate-spin" />
      {{ updating ? 'Mise à jour de la page…' : 'La page se met à jour à chaque case cochée.' }}
    </p>

    <button
      type="button"
      class="hover:bg-raised flex min-h-11 w-full items-center gap-2 rounded-md px-3 text-lg transition-colors"
      :class="originStore.origins.length ? 'font-medium' : 'text-accent font-bold'"
      :aria-pressed="!originStore.origins.length"
      @click="originStore.choose([])"
    >
      Tous les pays<Check v-if="!originStore.origins.length" class="size-5 shrink-0" />
    </button>

    <fieldset class="border-line mt-2 border-t pt-2">
      <legend class="sr-only">Groupes de pays</legend>
      <label
        v-for="{ value, name, hint } in ORIGIN_GROUPS"
        :key="value"
        :class="[optionClass, 'items-start']"
      >
        <input
          type="checkbox"
          :class="[boxClass, 'mt-0.5']"
          :checked="originStore.origins.includes(value)"
          @change="originStore.toggle(value)"
        />
        <span class="leading-tight">
          <span class="block text-lg leading-tight font-medium">{{ name }}</span>
          <span class="text-muted text-[0.9375rem]">{{ hint }}</span>
        </span>
      </label>
    </fieldset>

    <fieldset class="border-line mt-2 border-t pt-3">
      <legend class="sr-only">Pays</legend>
      <div class="relative">
        <Search
          class="text-muted pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2"
        />
        <input
          v-model="search"
          type="search"
          autocomplete="off"
          placeholder="Chercher un pays"
          aria-label="Chercher un pays"
          class="field bg-ground placeholder:text-muted min-h-11 w-full rounded-full pr-4 pl-10 text-lg"
          @input="onSearch"
        />
      </div>
      <!-- Always the same height, so that the menu does not jump during a search -->
      <div class="mt-2 h-44 overflow-y-auto">
        <ul class="grid min-[360px]:grid-cols-2">
          <li v-for="{ code, name } in countries" :key="code" class="min-w-0">
            <label :class="[optionClass, 'items-center']">
              <input
                type="checkbox"
                :class="boxClass"
                :checked="originStore.origins.includes(code)"
                @change="originStore.toggle(code)"
              />
              <span class="min-w-0 text-lg leading-tight font-medium break-words">{{ name }}</span>
            </label>
          </li>
        </ul>
        <p v-if="!countries.length" role="status" class="text-muted px-3 py-2">
          Aucun pays trouvé.
        </p>
      </div>
    </fieldset>
  </FilterMenu>
</template>
