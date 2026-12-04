// If a newer service worker is installed but waiting (registerType 'prompt' keeps it waiting until
// the user accepts), tell it to take over and wait until it controls the page. Used by the crash
// screen's Reload: the shell — and UpdatePrompt with it — may be what crashed, so a fixed build
// would otherwise never activate (a plain reload keeps the waiting worker waiting).
// Never throws; resolves after `timeoutMs` at the latest. No service worker (dev, tests) → no-op.
export async function activateWaitingServiceWorker(timeoutMs = 3000): Promise<void> {
  const sw = typeof navigator === 'undefined' ? undefined : navigator.serviceWorker
  if (!sw) return
  try {
    const waiting = (await sw.getRegistration())?.waiting
    if (!waiting) return
    await new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, timeoutMs)
      sw.addEventListener(
        'controllerchange',
        () => {
          clearTimeout(timer)
          resolve()
        },
        { once: true }
      )
      // Workbox's generated worker calls skipWaiting() on this message
      waiting.postMessage({ type: 'SKIP_WAITING' })
    })
  } catch {
    // Registration lookup / messaging failed — reload anyway
  }
}

// Before 0.4.77 the service worker cached the CSV in this Cache Storage entry. The worker no longer
// does, and Workbox only cleans its precaches, so the page deletes it (every start: an old worker
// still controlling the tab may recreate it until the update is accepted). Never throws.
export const LEGACY_DATA_CACHE = 'tvdash-data'

export async function deleteLegacyDataCache(): Promise<void> {
  try {
    if (typeof caches === 'undefined') return
    await caches.delete(LEGACY_DATA_CACHE)
  } catch {
    // Storage blocked — nothing to clean
  }
}
