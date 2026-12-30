import type { Plugin } from 'vite'

// Vite replaces the components of an open page, but the Pinia stores already created keep their old
// code: the new components would then talk to old stores. Any script change reloads the page.
export const reloadOnScriptChange = (): Plugin => ({
  name: 'reload-on-script-change',
  apply: 'serve',
  hotUpdate({ file, modules }) {
    if (this.environment.name !== 'client') return
    if (!file.endsWith('.ts') || !modules.some(({ type }) => type === 'js')) return
    this.environment.hot.send({ type: 'full-reload' })
    return []
  },
})
