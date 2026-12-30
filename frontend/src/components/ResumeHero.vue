<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import type { ProgressEntry } from '@shared/types/progress.d.ts'
import BaseButton from '@/components/BaseButton.vue'
import MediaBackdrop from '@/components/MediaBackdrop.vue'
import { useNextEpisode } from '@/composables/useNextEpisode'
import { backdropUrl } from '@/utils/media'
import { Check, ChevronLeft, ChevronRight } from '@lucide/vue'

const MAX_SLIDES = 5
const SWIPE_DISTANCE = 50
// After a show has left on its own, so that a second click does not mark the next one
const SETTLE_DELAY = 600

const props = defineProps<{
  // The shows with an episode to watch, never empty
  entries: ProgressEntry[]
}>()

const { saving, watchNext } = useNextEpisode()

const order = ref<number[]>([])
const currentId = ref<number>()
const settling = ref(false)
let settleTimer: ReturnType<typeof setTimeout> | undefined

// The shows keep their place while the page is open, although the last one watched moves first
watch(
  () => props.entries,
  (entries) => {
    const ids = entries.map(({ tmdbId }) => tmdbId)
    const previous = order.value
    const kept = previous.filter((id) => ids.includes(id))
    const slides = [...kept, ...ids.filter((id) => !kept.includes(id))].slice(0, MAX_SLIDES)
    order.value = slides
    if (currentId.value !== undefined && slides.includes(currentId.value)) return

    const position = previous.indexOf(currentId.value ?? -1)
    currentId.value = previous.slice(position + 1).find((id) => slides.includes(id)) ?? slides[0]
    if (position < 0) return
    settling.value = true
    clearTimeout(settleTimer)
    settleTimer = setTimeout(() => (settling.value = false), SETTLE_DELAY)
  },
  { immediate: true },
)

const slides = computed(() =>
  order.value.flatMap((id) => props.entries.find(({ tmdbId }) => tmdbId === id) ?? []),
)
const index = computed(() =>
  Math.max(
    slides.value.findIndex(({ tmdbId }) => tmdbId === currentId.value),
    0,
  ),
)
const current = computed(() => slides.value[index.value])

const getImages = ({ backdropPath, posterPath }: ProgressEntry) => ({
  backdrop_path: backdropPath,
  poster_path: posterPath,
})

const show = (position: number) => {
  const { length } = slides.value
  currentId.value = slides.value[(position + length) % length].tmdbId
}
const move = (step: 1 | -1) => show(index.value + step)

// Only the next picture is loaded ahead
watch(
  () =>
    slides.value.length > 1 &&
    backdropUrl(getImages(slides.value[(index.value + 1) % slides.value.length])),
  (url) => {
    if (url) new Image().src = url
  },
  { immediate: true },
)

const section = useTemplateRef('section')

// The arrow keys work from the banner, or when nothing has the focus
const onKeydown = (event: KeyboardEvent) => {
  const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key] as 1 | -1 | undefined
  if (!step || slides.value.length < 2 || event.defaultPrevented) return
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  const target = event.target as Node
  if (target !== document.body && !section.value?.contains(target)) return
  event.preventDefault()
  move(step)
}

let touchStart: { x: number; y: number } | null = null

const onPointerDown = ({ pointerType, clientX, clientY }: PointerEvent) => {
  touchStart = pointerType === 'touch' ? { x: clientX, y: clientY } : null
}

const onPointerUp = ({ clientX, clientY }: PointerEvent) => {
  if (!touchStart || slides.value.length < 2) return
  const x = clientX - touchStart.x
  const y = clientY - touchStart.y
  touchStart = null
  if (Math.abs(x) >= SWIPE_DISTANCE && Math.abs(x) > Math.abs(y)) move(x < 0 ? 1 : -1)
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  clearTimeout(settleTimer)
})

const arrowClasses =
  'bg-ground/70 hover:bg-raised mouse:flex hidden size-10 items-center justify-center rounded-full transition-colors'
</script>

<template>
  <section
    ref="section"
    class="gutter relative isolate -mt-14 flex min-h-[72svh] items-end pt-32 pb-10 md:-mt-16 md:min-h-[78svh] md:pb-16"
    :class="{ 'touch-pan-y touch-pinch-zoom': slides.length > 1 }"
    aria-label="À suivre"
    @pointerdown="onPointerDown"
    @pointerup="onPointerUp"
    @pointercancel="touchStart = null"
  >
    <!-- The picture leaving stays under the new one, so that the page never shows through -->
    <Transition
      enter-active-class="transition-opacity duration-500"
      enter-from-class="opacity-0"
      leave-active-class="transition-opacity duration-500"
    >
      <MediaBackdrop :key="current.tmdbId" :media="getImages(current)" />
    </Transition>

    <div class="w-full max-w-2xl">
      <!-- All in the same cell: the tallest one sets the height, and the buttons never move -->
      <div class="grid items-end" aria-live="polite">
        <div
          v-for="entry in slides"
          :key="entry.tmdbId"
          class="col-start-1 row-start-1 transition-[opacity,visibility] duration-300"
          :class="{ 'invisible opacity-0': entry.tmdbId !== current.tmdbId }"
        >
          <p class="text-xl font-semibold">À suivre</p>
          <component
            :is="entry.tmdbId === current.tmdbId ? 'h1' : 'p'"
            class="title mt-2 text-6xl md:text-8xl"
            :class="{ 'line-clamp-3': slides.length > 1 }"
          >
            {{ entry.title }}
          </component>
          <p
            v-if="entry.next"
            class="mt-4 text-lg font-semibold"
            :class="{ 'line-clamp-2': slides.length > 1 }"
          >
            Saison {{ entry.next.seasonNumber }}, épisode {{ entry.next.episodeNumber }}&nbsp;:
            {{ entry.next.name }}
          </p>
        </div>
      </div>

      <div class="mt-6 flex flex-wrap gap-3">
        <BaseButton
          size="lg"
          :icon="Check"
          :loading="saving"
          :disabled="settling"
          @click="watchNext(current)"
        >
          Épisode vu
        </BaseButton>
        <BaseButton
          :to="{ name: 'MediaDetail', params: { type: 'tv', id: current.tmdbId } }"
          variant="ghost"
          size="lg"
        >
          Voir la fiche
        </BaseButton>
      </div>
    </div>

    <!-- Out of the flow: the banner is the same with a single show -->
    <div
      v-if="slides.length > 1"
      class="absolute inset-x-0 bottom-2 flex items-center justify-center gap-3 md:right-(--gutter) md:bottom-5 md:left-auto"
    >
      <button type="button" :class="arrowClasses" aria-label="Série précédente" @click="move(-1)">
        <ChevronLeft class="size-5" />
      </button>
      <div class="flex">
        <button
          v-for="(entry, position) in slides"
          :key="entry.tmdbId"
          type="button"
          class="group flex size-6 items-center justify-center"
          :aria-label="entry.title"
          :aria-current="position === index || undefined"
          @click="show(position)"
        >
          <span
            class="size-2 rounded-full transition-colors"
            :class="position === index ? 'bg-accent' : 'bg-ink/40 group-hover:bg-ink/70'"
          ></span>
        </button>
      </div>
      <button type="button" :class="arrowClasses" aria-label="Série suivante" @click="move(1)">
        <ChevronRight class="size-5" />
      </button>
    </div>
  </section>
</template>
