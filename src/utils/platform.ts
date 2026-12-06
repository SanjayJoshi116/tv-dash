// The platform modifier for `Mod+<key>` shortcuts: ⌘ on Apple platforms, Ctrl elsewhere.
// navigator.platform is deprecated but still the most direct signal; the userAgent is the fallback.
export function isMac(
  nav: Pick<Navigator, 'platform' | 'userAgent'> | undefined = globalThis.navigator
): boolean {
  if (!nav) return false
  return /Mac|iPhone|iPad|iPod/.test(nav.platform || nav.userAgent || '')
}

// useHotkeys keys as shown to people: 'Mod+k' → 'Ctrl K' / '⌘ K'; 'g d' → 'g d'
export function formatKeys(keys: string, mac = isMac()): string {
  return keys
    .split(' ')
    .map((k) =>
      k.replace(/^Mod\+(.+)$/, (_, key: string) => `${mac ? '⌘' : 'Ctrl'} ${key.toUpperCase()}`)
    )
    .join(' ')
}

// A key sequence as a compact hint (sidebar items): 'g s' → 'G S'
export function formatKeyHint(keys: string, mac = isMac()): string {
  return formatKeys(keys, mac).toUpperCase()
}
