<script setup lang="ts">
import type { LocationQueryRaw } from 'vue-router'
import { Check } from '@lucide/vue'
import FilterMenu from '@/components/FilterMenu.vue'
import type { Genre } from '@/utils/genres'

defineProps<{
  genres: Genre[]
  current?: Genre
  // Kept from one genre to another
  sortQuery?: LocationQueryRaw
}>()

const linkClass = (selected: boolean) => [
  'flex min-h-11 items-center gap-2 rounded-md px-3 py-1.5 text-lg leading-tight transition-colors hover:bg-raised',
  selected ? 'text-accent font-bold' : 'font-medium',
]
</script>

<template>
  <FilterMenu
    label="Genre"
    :text="current?.name ?? 'Tous les genres'"
    :active="!!current"
    panel-class="md:w-176"
  >
    <nav aria-label="Genres">
      <RouterLink
        :to="{ query: {} }"
        :class="linkClass(!current)"
        :aria-current="current ? undefined : 'true'"
      >
        Tous les genres<Check v-if="!current" class="size-5 shrink-0 max-md:hidden" />
      </RouterLink>
      <ul class="border-line mt-2 columns-2 gap-2 border-t pt-2 md:columns-3 md:gap-4">
        <li v-for="genre in genres" :key="genre.id" class="break-inside-avoid">
          <RouterLink
            :to="{ query: { genre: genre.id, ...sortQuery } }"
            :class="linkClass(genre.id === current?.id)"
            :aria-current="genre.id === current?.id ? 'true' : undefined"
          >
            {{ genre.name
            }}<Check v-if="genre.id === current?.id" class="size-5 shrink-0 max-md:hidden" />
          </RouterLink>
        </li>
      </ul>
    </nav>
  </FilterMenu>
</template>
