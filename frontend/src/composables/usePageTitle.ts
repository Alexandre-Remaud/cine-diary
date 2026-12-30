import { watchEffect } from 'vue'

export const setPageTitle = (title?: string | null) => {
  document.title = title ? `${title} · CineDiary` : 'CineDiary'
}

// For a page named after what it loads, the others have theirs in the router
export function usePageTitle(getTitle: () => string | null | undefined) {
  watchEffect(() => setPageTitle(getTitle()))
}
