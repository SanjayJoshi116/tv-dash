// FNV-1a 32-bit over a string's UTF-16 code units — a stable fingerprint, not for security
export function fnv1a(text: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h
}

// Hex fingerprint of a short string list (e.g. the CSV warnings a user dismissed). Persisted: its
// output must never change
export function hashWarnings(list: readonly string[]): string {
  return fnv1a(list.join('\n')).toString(16).padStart(8, '0')
}
