<script setup lang="ts">
import { computed, ref, useSlots, watch, type Component } from 'vue'
import { CircleAlert } from '@lucide/vue'

const props = defineProps<{
  label?: string
  modelValue: string
  placeholder?: string
  type?: 'email' | 'password'
  error?: string | null
  // Red border without a message, when the hint already says what is wrong
  invalid?: boolean
  disabled?: boolean
  autocomplete?: string
  maxlength?: number
  icon?: Component
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
  (e: 'input', event: Event): void
  (e: 'focus', event: FocusEvent): void
  (e: 'blur', event: FocusEvent): void
}>()

const inputId = `input-${Math.random().toString(36).substr(2, 9)}`

const internalValue = ref(props.modelValue)

watch(
  () => props.modelValue,
  (val) => {
    internalValue.value = val
  },
)

watch(internalValue, (val) => {
  emit('update:modelValue', val)
})

const baseClasses =
  'bg-surface placeholder:text-muted/70 block min-h-12 w-full rounded-lg border px-4 transition-colors disabled:cursor-not-allowed disabled:opacity-50'
const errorClasses = 'border-danger'
const normalClasses = 'border-line hover:border-muted'

const slots = useSlots()
const describedBy = computed(
  () =>
    [slots.hint && `${inputId}-hint`, props.error && `${inputId}-error`]
      .filter(Boolean)
      .join(' ') || undefined,
)

const classes = computed(() => [
  baseClasses,
  props.icon ? 'pl-12' : '',
  props.error || props.invalid ? errorClasses : normalClasses,
])
</script>

<template>
  <div class="flex flex-col gap-1.5">
    <label v-if="label" :for="inputId" class="font-semibold">
      {{ label }}
    </label>

    <div class="relative">
      <component
        v-if="icon"
        :is="icon"
        class="text-muted pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2"
      />
      <input
        :id="inputId"
        :type="type || 'text'"
        :placeholder="placeholder"
        :disabled="disabled"
        :autocomplete="autocomplete"
        :maxlength="maxlength"
        :class="classes"
        :aria-invalid="!!error || invalid"
        :aria-describedby="describedBy"
        v-model="internalValue"
        @input="(e) => emit('input', e)"
        @focus="(e) => emit('focus', e)"
        @blur="(e) => emit('blur', e)"
      />
    </div>

    <div v-if="$slots.hint" :id="`${inputId}-hint`">
      <slot name="hint" />
    </div>

    <p
      v-if="error"
      :id="`${inputId}-error`"
      role="alert"
      class="text-danger flex items-center gap-2 text-sm"
    >
      <CircleAlert class="size-4 shrink-0" aria-hidden="true" />
      {{ error }}
    </p>
  </div>
</template>
