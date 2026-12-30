<script setup lang="ts">
import { computed } from 'vue'
import { Check } from '@lucide/vue'
import FilterMenu from '@/components/FilterMenu.vue'
import { useOriginStore } from '@/stores/originStore'
import { ORIGINS } from '@/utils/origins'

const originStore = useOriginStore()

const text = computed(
  () =>
    ORIGINS.filter(({ value }) => originStore.origins.includes(value))
      .map(({ name }) => name)
      .join(', ') || 'Tous les pays',
)

const optionClass =
  'has-focus-visible:outline-accent hover:bg-raised flex min-h-11 cursor-pointer items-start gap-3 rounded-md px-3 py-2 transition-colors has-focus-visible:outline-2'
const boxClass = 'accent-accent mt-1 size-5 shrink-0 cursor-pointer outline-none'
</script>

<template>
  <FilterMenu
    label="Origine"
    :text="text"
    :active="!!originStore.origins.length"
    panel-class="md:w-100"
  >
    <fieldset>
      <legend class="sr-only">Origine</legend>
      <button
        type="button"
        class="hover:bg-raised flex min-h-11 w-full items-center gap-2 rounded-md px-3 text-lg transition-colors"
        :class="originStore.origins.length ? 'font-medium' : 'text-accent font-bold'"
        :aria-pressed="!originStore.origins.length"
        @click="originStore.choose([])"
      >
        Tous les pays<Check v-if="!originStore.origins.length" class="size-5 shrink-0" />
      </button>
      <div class="border-line mt-2 border-t pt-2">
        <label v-for="{ value, name, countries } in ORIGINS" :key="value" :class="optionClass">
          <input
            type="checkbox"
            :class="boxClass"
            :checked="originStore.origins.includes(value)"
            @change="originStore.toggle(value)"
          />
          <span class="leading-tight">
            <span class="block text-lg leading-tight font-medium">{{ name }}</span>
            <span class="text-muted text-[0.9375rem]">{{ countries }}</span>
          </span>
        </label>
      </div>
    </fieldset>
  </FilterMenu>
</template>
