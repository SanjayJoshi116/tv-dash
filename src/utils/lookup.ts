// Own-key lookup on a plain object: a plain `map[key]` returns an inherited Object.prototype
// member for keys like 'constructor' / 'toString', skipping `??` fallbacks. Only for static config
// tables (GENRE_COLORS, STATUS_TEXT, hotkey bindings) and persisted records (personal marks / notes,
// settings) — a runtime map keyed by CSV text is a `Map` instead (v0.4.119), no helper needed
export function lookup<T>(map: Record<string, T>, key: string): T | undefined {
  return Object.prototype.hasOwnProperty.call(map, key) ? map[key] : undefined
}
