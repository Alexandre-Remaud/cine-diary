import { describe, expect, it, vi } from 'vitest'
import { reloadOnScriptChange } from '../../reloadOnScriptChange'

const change = (file: string, type: 'js' | 'css', environment = 'client') => {
  const send = vi.fn()
  const { hotUpdate } = reloadOnScriptChange()
  const context = { environment: { name: environment, hot: { send } } }
  ;(hotUpdate as (...args: unknown[]) => unknown).call(context, { file, modules: [{ type }] })
  return send
}

describe('reloadOnScriptChange', () => {
  it('reloads the open pages when a script changes, so that no store keeps its old code', () => {
    expect(change('/src/stores/originStore.ts', 'js')).toHaveBeenCalledExactlyOnceWith({
      type: 'full-reload',
    })
  })

  it('lets Vite replace a component or a style', () => {
    expect(change('/src/components/OriginPicker.vue', 'js')).not.toHaveBeenCalled()
    expect(change('/src/utils/origins.ts', 'css')).not.toHaveBeenCalled()
  })
})
