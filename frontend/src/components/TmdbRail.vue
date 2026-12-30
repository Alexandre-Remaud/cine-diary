<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch, type Component } from 'vue'
import type { TmdbMedia } from '@shared/types/tmdb.d.ts'
import MediaPoster from '@/components/MediaPoster.vue'
import { getRoute, getTitle, getVote, getYear } from '@/utils/media'
import { ChevronLeft, ChevronRight, Star } from 'lucide-vue-next'

const props = defineProps<{
  title: string
  items: TmdbMedia[]
  loading?: boolean
  error?: string | null
  icon?: Component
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
          :aria-label="`${title} : précédents`"
          @click="scroll(-1)"
        >
          <ChevronLeft class="size-5" />
        </button>
        <button
          type="button"
          :class="arrowClasses"
          :disabled="!canScrollForward"
          :aria-label="`${title} : suivants`"
          @click="scroll(1)"
        >
          <ChevronRight class="size-5" />
        </button>
      </div>
    </div>

    <div v-if="loading" class="gutter mt-4 flex gap-4 overflow-hidden" aria-busy="true">
      <p class="sr-only">Chargement...</p>
      <div v-for="n in 10" :key="n" :class="itemClasses">
        <div class="bg-surface aspect-2/3 animate-pulse rounded-md"></div>
      </div>
    </div>

    <p v-else-if="error" class="gutter text-danger mt-4">{{ error }}</p>

    <ul
      v-else-if="items.length"
      ref="track"
      class="gutter no-scrollbar mt-1 flex snap-x scroll-px-(--gutter) gap-4 overflow-x-auto py-3 lg:gap-5"
      @scroll.passive="updateArrows"
    >
      <li v-for="item in items" :key="item.id" :class="itemClasses">
        <RouterLink :to="getRoute(item)" class="group block rounded-md">
          <MediaPoster
            :path="item.poster_path"
            :title="getTitle(item)"
            class="group-hover:ring-ink ring-2 ring-transparent transition-shadow"
          />
          <p class="mt-3 truncate leading-snug font-semibold">{{ getTitle(item) }}</p>
          <p class="text-muted flex items-center gap-2 text-[0.9375rem]">
            {{ getYear(item) }}
            <span class="flex items-center gap-1">
              <Star class="fill-accent text-accent size-3.5" />{{ getVote(item) }}
            </span>
          </p>
        </RouterLink>
      </li>
    </ul>

    <p v-else class="gutter text-muted mt-4">Aucun élément</p>
  </section>
</template>
