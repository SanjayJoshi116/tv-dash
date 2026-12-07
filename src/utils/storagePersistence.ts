// The browser's storage-persistence API (navigator.storage.persist / persisted): kept storage isn't
// evicted under storage pressure. Feature-detected, never throws; null = the browser can't tell /
// can't be asked.

type Method = 'persist' | 'persisted'
type StorageManagerLike = Partial<Record<Method, () => Promise<boolean>>>

async function call(method: Method): Promise<boolean | null> {
  try {
    const manager = (globalThis.navigator as { storage?: StorageManagerLike } | undefined)?.storage
    return typeof manager?.[method] === 'function' ? await manager[method]() : null
  } catch {
    return null
  }
}

export const isPersisted = (): Promise<boolean | null> => call('persisted')

// Chromium decides silently; Firefox may ask the user (needs a user gesture — call it from an edit)
export const requestPersist = (): Promise<boolean | null> => call('persist')
