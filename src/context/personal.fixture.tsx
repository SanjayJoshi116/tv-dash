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
