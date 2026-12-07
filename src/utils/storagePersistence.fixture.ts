import { vi } from 'vitest'

// A fake navigator.storage (jsdom has none), stubbed as a global: `persisted` = what the browser
// reports now; `persist()` grants. `supported: false` = a browser without the API. Undo with
// vi.unstubAllGlobals().
export function stubStoragePersistence({ persisted = false, supported = true } = {}) {
  const storage = {
    persist: vi.fn(async () => true),
    persisted: vi.fn(async () => persisted),
  }
  // A view of the real navigator with `storage` replaced. Its properties are prototype getters that
  // only run on the real object: a spread copies none of them, an inheriting object throws
  const real = navigator
  vi.stubGlobal(
    'navigator',
    new Proxy(real, {
      get(target, prop) {
        if (prop === 'storage') return supported ? storage : undefined
        const value: unknown = Reflect.get(target, prop, target)
        return typeof value === 'function' ? (value.bind(target) as unknown) : value
      },
    })
  )
  return storage
}
