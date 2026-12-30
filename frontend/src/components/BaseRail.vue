<script lang="ts">
// How far each rail was scrolled, by page of the history
const railScrolls = new Map<string, number>()
</script>

<script setup lang="ts" generic="T">
import { nextTick, onBeforeUnmount, onMounted, ref, watch, type Component } from 'vue'
import RetryError from '@/components/RetryError.vue'
import { ChevronLeft, ChevronRight } from '@lucide/vue'

const props = defineProps<{
  title: string
  items: T[]
  itemKey: (item: T) => string
  loading?: boolean
  error?: string | null
  icon?: Component
  // Offered with the error
  retry?: () => void
}>()

const track = ref<HTMLElement | null>(null)
const canScrollBack = ref(false)
const canScrollForward = ref(false)

const updateArrows = () => {
  const el = track.value
  canScrollBack.value = !!el && el.scrollLeft > 1
  canScrollForward.value = !!el && el.scrollLeft + el.clientWidth < el.scrollWidth - 1
}

const scroll = (direction: 1 | -1) => {
  const el = track.value
  el?.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: 'smooth' })
}

watch(
  () => [props.items, props.loading],
  () => nextTick(updateArrows),
)

// The router marks the pages of the history that were left: going back to one also puts its rails
// where they were
const { position, scroll: left } = window.history.state ?? {}
const key = `${position}-${props.title}`
let savedScroll = left ? railScrolls.get(key) : undefined
watch(track, (el) => {
  if (!el || !savedScroll) return
  el.scrollLeft = savedScroll
  savedScroll = undefined
})
onBeforeUnmount(() => railScrolls.set(key, track.value?.scrollLeft ?? 0))

onMounted(() => {
  updateArrows()
  window.addEventListener('resize', updateArrows)
})

onBeforeUnmount(() => window.removeEventListener('resize', updateArrows))

const itemClasses = 'w-36 shrink-0 snap-start sm:w-44 lg:w-52'
const arrowClasses =
  'bg-raised hover:bg-line flex size-10 items-center justify-center rounded-full transition-colors disabled:opacity-40'
</script>

<template>
  <section>
    <div class="gutter flex items-center justify-between gap-4">
      <h2 class="title flex items-center gap-2.5 text-3xl md:text-4xl">
        <component v-if="icon" :is="icon" class="text-accent size-6 shrink-0" />{{ title }}
      </h2>
      <div v-if="canScrollBack || canScrollForward" class="hidden gap-2 md:flex">
        <button
          type="button"
          :class="arrowClasses"
          :disabled="!canScrollBack"
          :aria-label="`${title}&nbsp;: précédents`"
          @click="scroll(-1)"
        >
          <ChevronLeft class="size-5" />
        </button>
        <button
          type="button"
          :class="arrowClasses"
          :disabled="!canScrollForward"
          :aria-label="`${title}&nbsp;: suivants`"
          @click="scroll(1)"
        >
          <ChevronRight class="size-5" />
        </button>
      </div>
    </div>

    <!-- The titles already there stay during a reload, so that the page keeps its scroll -->
    <div
      v-if="loading && !items.length"
      class="gutter mt-4 flex gap-4 overflow-hidden"
      aria-busy="true"
    >
      <p class="sr-only">Chargement...</p>
      <div v-for="n in 10" :key="n" :class="itemClasses">
        <div class="bg-surface aspect-2/3 animate-pulse rounded-md"></div>
      </div>
    </div>

    <ul
      v-else-if="items.length"
      ref="track"
      class="gutter no-scrollbar mt-1 flex snap-x scroll-px-(--gutter) gap-4 overflow-x-auto py-3 lg:gap-5"
      @scroll.passive="updateArrows"
    >
      <li v-for="item in items" :key="itemKey(item)" :class="itemClasses">
        <slot :item="item" />
      </li>
    </ul>

    <template v-else-if="error">
      <RetryError v-if="retry" :message="error" class="gutter mt-4" @retry="retry" />
      <p v-else class="gutter text-danger mt-4">{{ error }}</p>
    </template>

    <p v-else class="gutter text-muted mt-4">Aucun élément</p>
  </section>
</template>
