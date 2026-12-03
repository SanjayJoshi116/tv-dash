import type { TvId } from '../types/series'

// A route param / stored key → a TV ID: canonical positive integers only, as the parser accepts
// them (`0x1`, `1e0`, `01`, ` 1`, `1.0` are not show 1; beyond 2^53 can't be one either: the parser skips those rows). useParams
// already decodes the param: never decode it again (a literal `%41` stays `%41`)
export function parseTvId(param: string | undefined): TvId | null {
  if (param == null || !/^[1-9]\d*$/.test(param)) return null
  const n = Number(param)
  return Number.isSafeInteger(n) ? (n as TvId) : null
}
