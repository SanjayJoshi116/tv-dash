import type { Filters } from '../types/filters'
import { parseFilters } from './showFilters'
import { PROGRESS_LABELS } from '../constants/labels'
import { languageName } from './derive'

// Named Shows views (filters + sort) — the saved setting `filterPresets`. Pure: parse an untrusted
// stored value, add / replace / remove, and a default name from the filters.

export interface FilterPreset {
  name: string
  filters: Filters
}

export const PRESET_NAME_MAX = 40
export const PRESET_LIMIT = 12

const cleanName = (raw: unknown): string | null => {
  if (typeof raw !== 'string') return null
  const name = raw.trim()
  return name && name.length <= PRESET_NAME_MAX ? name : null
}

// Stored value → presets: non-array → []; entries without a valid name dropped; filters validated
// field by field (parseFilters — an old or corrupt shape falls back per field); same name → first
// wins; at most PRESET_LIMIT
export function parsePresets(raw: unknown): FilterPreset[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  const out: FilterPreset[] = []
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue
    const e = entry as Record<string, unknown>
    const name = cleanName(e.name)
    if (!name || seen.has(name)) continue
    seen.add(name)
    out.push({ name, filters: parseFilters(e.filters) })
    if (out.length === PRESET_LIMIT) break
  }
  return out
}

// Adds a preset, replacing one with the same name in place; null when the name is invalid or the
// list is full (and the name is new)
export function addPreset(
  list: readonly FilterPreset[],
  preset: FilterPreset
): FilterPreset[] | null {
  const name = cleanName(preset.name)
  if (!name) return null
  const i = list.findIndex((p) => p.name === name)
  if (i >= 0) return list.map((p, j) => (j === i ? { name, filters: preset.filters } : p))
  if (list.length >= PRESET_LIMIT) return null
  return [...list, { name, filters: preset.filters }]
}

export const removePreset = (list: readonly FilterPreset[], name: string): FilterPreset[] =>
  list.filter((p) => p.name !== name)

// Default name for "Save view": the active filters in words, cut to PRESET_NAME_MAX
export function presetSummary(f: Filters): string {
  const parts = [
    f.search && `"${f.search}"`,
    ...f.genres,
    ...f.statuses,
    f.progress !== 'all' && PROGRESS_LABELS[f.progress],
    f.rating && `Rating ${f.rating[0]}–${f.rating[1]}`,
    f.years && `${f.years[0]}–${f.years[1]}`,
    ...f.languages.map(languageName),
    ...f.networks,
  ].filter((x): x is string => !!x)
  const text = parts.join(', ') || 'My view'
  return text.length > PRESET_NAME_MAX ? `${text.slice(0, PRESET_NAME_MAX - 1).trimEnd()}…` : text
}
