import { usePersonal, type PersonalValue } from './usePersonal'

// Test helper: a <Probe /> to render inside PersonalProvider, every value it handed out (`seen`),
// and `api` — always the latest value
export function personalProbe() {
  const seen: PersonalValue[] = []
  function Probe() {
    seen.push(usePersonal())
    return null
  }
  const api = new Proxy({} as PersonalValue, {
    get: (_, key: keyof PersonalValue) => seen[seen.length - 1]![key],
  })
  return { seen, Probe, api }
}

// Raw stored entries: `n` favorites (TV IDs 1…n), all last edited at `updatedAt`
export const favoriteEntries = (n: number, updatedAt: number) =>
  Object.fromEntries(
    Array.from({ length: n }, (_, i) => [String(i + 1), { favorite: true as const, updatedAt }])
  )
