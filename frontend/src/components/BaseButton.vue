<script setup lang="ts">
import { computed, type Component } from 'vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'

const props = defineProps<{
  to?: RouteLocationRaw
  // A page outside of the app, opened in a new tab
  href?: string
  'aria-label'?: string
  'aria-expanded'?: boolean
  type?: 'button' | 'submit' | 'reset'
  disabled?: boolean
  loading?: boolean
  variant?: 'primary' | 'secondary' | 'danger' | 'text' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
  icon?: Component
  iconPosition?: 'left' | 'right'
}>()

const emit = defineEmits<{
  (e: 'click', event: MouseEvent): void
}>()

const baseClasses =
  'inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50'

const variantClasses: Record<string, string> = {
  primary: 'bg-ink text-ground hover:bg-ink/85',
  secondary: 'bg-raised text-ink hover:bg-line',
  danger: 'bg-danger text-ground hover:bg-danger/85',
  text: 'text-muted hover:text-ink',
  ghost: 'text-ink ring-1 ring-inset ring-line hover:bg-raised',
}

const sizeClasses: Record<string, string> = {
  sm: 'min-h-10 px-4 text-base',
  md: 'min-h-11 px-6 text-base',
  lg: 'min-h-13 px-8 text-lg',
}

// Only those of its kind: an empty `href` would erase the one of a RouterLink
const linkAttributes = computed(() => {
  if (props.to) return { to: props.to }
  if (props.href) return { href: props.href, target: '_blank', rel: 'noopener noreferrer' }
  return {}
})

const classes = computed(() => [
  baseClasses,
  variantClasses[props.variant || 'primary'],
  sizeClasses[props.size || 'md'],
])
</script>

<template>
  <component
    :is="to ? RouterLink : href ? 'a' : 'button'"
    v-bind="linkAttributes"
    :aria-label="props['aria-label']"
    :aria-expanded="props['aria-expanded']"
    :type="to || href ? undefined : type || 'button'"
    :disabled="disabled || loading"
    :class="classes"
    @click="emit('click', $event)"
  >
    <span v-if="loading" class="flex items-center gap-2">
      <svg
        class="animate-spin h-4 w-4 text-current"
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
      >
        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
        <path
          class="opacity-75"
          fill="currentColor"
          d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 00-8 8h4l-3 3 3 3H4z"
        />
      </svg>
      <slot name="loading">Chargement...</slot>
    </span>

    <template v-else>
      <component v-if="icon && iconPosition !== 'right'" :is="icon" class="w-5 h-5" />

      <slot />

      <component v-if="icon && iconPosition === 'right'" :is="icon" class="w-5 h-5" />
    </template>
  </component>
</template>
