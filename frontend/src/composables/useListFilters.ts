import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const TYPING_PAUSE_MS = 300

// The URL holds the filters of a list, so that they survive a reload and the back button
export function useListFilters() {
  const route = useRoute()
  const router = useRouter()

  const setQuery = (name: string, value: string, defaultValue: string) =>
    router.replace({
      query: { ...route.query, [name]: value === defaultValue ? undefined : value },
    })

  // The first option is the default one, left out of the URL
  const useFilter = <T extends string>(name: string, options: readonly { value: T }[]) => {
    const defaultValue = options[0]!.value
    return computed<T>({
      get: () => options.find(({ value }) => value === route.query[name])?.value ?? defaultValue,
      set: (value) => setQuery(name, value, defaultValue),
    })
  }

  const query = computed(() => String(route.query.q ?? ''))
  const text = ref(query.value)
  let sentText = text.value
  let typingTimer: ReturnType<typeof setTimeout> | undefined
  watch(text, (value) => {
    clearTimeout(typingTimer)
    if (value === sentText) return
    typingTimer = setTimeout(() => {
      sentText = value
      setQuery('q', value, '')
    }, TYPING_PAUSE_MS)
  })
  watch(query, (value) => {
    // Changed by a link and not by the field, whose text may already be ahead of the URL
    if (value !== sentText) text.value = sentText = value
  })
  onBeforeUnmount(() => clearTimeout(typingTimer))

  // The sort is not a filter: it stays
  const reset = () => {
    clearTimeout(typingTimer)
    text.value = sentText = ''
    return router.replace({ query: { tri: route.query.tri } })
  }

  return { text, useFilter, reset }
}
