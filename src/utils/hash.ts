// FNV-1a 32-bit, hex — a stable fingerprint of a short string list (e.g. the CSV warnings a user
// dismissed), not for security
export function hashWarnings(list: readonly string[]): string {
  const text = list.join('\n')
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h.toString(16).padStart(8, '0')
}
