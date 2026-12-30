<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, type LocationQueryRaw } from 'vue-router'
import { Check, ChevronDown } from '@lucide/vue'
import type { Genre } from '@/utils/genres'

defineProps<{
  genres: Genre[]
  current?: Genre
  // Kept from one genre to another
  sortQuery?: LocationQueryRaw
}>()

const route = useRoute()
const open = ref(false)
const root = ref<HTMLElement | null>(null)
const button = ref<HTMLButtonElement | null>(null)

const onEscape = () => {
  if (!open.value) return
  open.value = false
  button.value?.focus()
}
const closeFromOutside = ({ target }: Event) => {
  if (!root.value?.contains(target as Node)) open.value = false
}

watch(
  () => route.fullPath,
  () => (open.value = false),
)
onMounted(() => {
  document.addEventListener('pointerdown', closeFromOutside)
  document.addEventListener('focusin', closeFromOutside)
})
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', closeFromOutside)
  document.removeEventListener('focusin', closeFromOutside)
})

const linkClass = (selected: boolean) => [
  'flex min-h-11 items-center gap-2 rounded-md px-3 py-1.5 text-lg leading-tight transition-colors hover:bg-raised',
  selected ? 'text-accent font-bold' : 'font-medium',
]
</script>

<template>
  <!-- Not positioned: the panel is as wide as the header around it, and right under the button -->
  <div ref="root" @keydown.esc="onEscape">
    <component :is="current ? 'h2' : 'div'" class="title text-4xl md:text-6xl">
      <button
        ref="button"
        type="button"
        class="group flex items-center gap-3 rounded-md text-left md:gap-4"
        :class="current ? 'text-accent' : 'text-muted hover:text-ink'"
        :aria-expanded="open"
        aria-controls="genres"
        @click="open = !open"
      >
        {{ current?.name ?? 'Tous les genres' }}
        <span
          class="bg-raised group-hover:bg-line text-ink flex size-9 shrink-0 items-center justify-center rounded-full transition-colors md:size-11"
        >
          <ChevronDown
            class="size-5 transition-transform md:size-6"
            :class="{ 'rotate-180': open }"
          />
        </span>
      </button>
    </component>

    <nav
      v-show="open"
      id="genres"
      aria-label="Genres"
      class="bg-surface ring-line absolute inset-x-(--gutter) z-30 mt-4 rounded-xl p-2 shadow-2xl ring-1 md:p-4 lg:top-full"
    >
      <RouterLink
        :to="{ query: {} }"
        :class="linkClass(!current)"
        :aria-current="current ? undefined : 'true'"
      >
        Tous les genres<Check v-if="!current" class="size-5 shrink-0 max-md:hidden" />
      </RouterLink>
      <ul class="border-line mt-2 columns-2 gap-2 border-t pt-2 md:columns-4 md:gap-4">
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
  </div>
</template>
