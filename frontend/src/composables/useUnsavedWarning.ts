import { onBeforeUnmount, onMounted } from 'vue'
import { useRouter, type Router } from 'vue-router'
import { useConfirmStore } from '@/stores/confirmStore'

interface Watcher {
  forms: Set<() => boolean>
  stop: () => void
}

// One warning for the whole page, even when several forms hold unsaved changes
const watchers = new WeakMap<Router, Watcher>()

const watchPage = (router: Router): Watcher => {
  const confirmStore = useConfirmStore()
  const forms = new Set<() => boolean>()
  const hasUnsavedChanges = () => [...forms].some((isDirty) => isDirty())
  const warnBeforeUnload = (event: BeforeUnloadEvent) => {
    if (hasUnsavedChanges()) event.preventDefault()
  }
  window.addEventListener('beforeunload', warnBeforeUnload)
  // A router guard and not onBeforeRouteLeave, which is not called from one title to another
  const removeGuard = router.beforeEach((to, from) => {
    if (to.path === from.path || !hasUnsavedChanges()) return true
    return confirmStore.ask({
      title: 'Quitter la page\u00a0?',
      message: 'Vos modifications ne sont pas enregistrées, elles seront perdues.',
      confirmLabel: 'Quitter la page',
      cancelLabel: 'Rester',
      danger: true,
    })
  })
  const stop = () => {
    window.removeEventListener('beforeunload', warnBeforeUnload)
    removeGuard()
  }
  return { forms, stop }
}

export function useUnsavedWarning(isDirty: () => boolean) {
  const router = useRouter()

  onMounted(() => {
    const watcher = watchers.get(router) ?? watchPage(router)
    watchers.set(router, watcher)
    watcher.forms.add(isDirty)
  })

  onBeforeUnmount(() => {
    const watcher = watchers.get(router)
    watcher?.forms.delete(isDirty)
    if (!watcher || watcher.forms.size) return
    watcher.stop()
    watchers.delete(router)
  })
}
