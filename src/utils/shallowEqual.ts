// Same own enumerable keys, each value Object.is-equal (one level deep). Non-objects: Object.is.
export function shallowEqual<T>(a: T, b: T): boolean {
  if (Object.is(a, b)) return true
  if (typeof a !== 'object' || a === null || typeof b !== 'object' || b === null) return false
  const keysA = Object.keys(a)
  const keysB = Object.keys(b)
  if (keysA.length !== keysB.length) return false
  const ra = a as Record<string, unknown>
  const rb = b as Record<string, unknown>
  return keysA.every((k) => Object.prototype.hasOwnProperty.call(rb, k) && Object.is(ra[k], rb[k]))
}
