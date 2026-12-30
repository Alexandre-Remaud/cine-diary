<script setup lang="ts">
import { computed } from 'vue'
import BaseInput from '@/components/BaseInput.vue'
import PasswordRule from '@/components/PasswordRule.vue'
import { meetsPasswordRules, PASSWORD_RULES } from '@/utils/validation'
import { Lock } from '@lucide/vue'

const props = defineProps<{
  label: string
  placeholder?: string
  // From validateNewPassword, set by a blur or a submit
  error?: string | null
}>()

const password = defineModel<string>({ required: true })

// The unmet rules then turn red, and say what is wrong better than a message
const isRefused = computed(() => !!props.error && !meetsPasswordRules(password.value))
</script>

<template>
  <BaseInput
    :label="label"
    type="password"
    v-model="password"
    :placeholder="placeholder"
    autocomplete="new-password"
    :icon="Lock"
    :error="password ? null : error"
    :invalid="isRefused"
  >
    <template #hint>
      <ul>
        <li v-for="rule in PASSWORD_RULES" :key="rule.label">
          <PasswordRule
            :label="rule.label"
            :met="rule.test(password)"
            :started="!!password"
            :refused="isRefused"
          />
        </li>
      </ul>
    </template>
  </BaseInput>
</template>
