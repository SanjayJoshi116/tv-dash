import { describe, it, expect } from 'vitest'
import {
  CHUNK_RELOAD_KEY,
  CHUNK_RELOAD_WINDOW_MS,
  isChunkLoadError,
  shouldAutoReload,
} from './chunkReload'

const memoryStorage = () => {
  const map = new Map<string, string>()
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    map,
  }
}

describe('isChunkLoadError', () => {
  it.each([
    'Failed to fetch dynamically imported module: https://x/assets/StatisticsPage-abc.js', // Chrome
    'error loading dynamically imported module: https://x/a.js', // Firefox
    'Importing a module script failed.', // Safari
    'ChunkLoadError: Loading chunk 3 failed.',
  ])('%s', (msg) => {
    expect(isChunkLoadError(new TypeError(msg))).toBe(true)
  })

  it('other errors are not', () => {
    for (const e of [
      new Error('Cannot read properties of undefined'),
      undefined,
      null,
      'boom',
      new Error('HTTP 500'),
    ]) {
      expect(isChunkLoadError(e)).toBe(false)
    }
  })
})

describe('shouldAutoReload', () => {
  it('first time → true and records the time', () => {
    const s = memoryStorage()
    expect(shouldAutoReload(1000, s)).toBe(true)
    expect(s.map.get(CHUNK_RELOAD_KEY)).toBe('1000')
  })

  it('again within the window → false; after it → true', () => {
    const s = memoryStorage()
    shouldAutoReload(1000, s)
    expect(shouldAutoReload(1000 + CHUNK_RELOAD_WINDOW_MS - 1, s)).toBe(false)
    expect(shouldAutoReload(1000 + CHUNK_RELOAD_WINDOW_MS, s)).toBe(true)
  })

  it('a garbage stored value counts as none', () => {
    const s = memoryStorage()
    s.setItem(CHUNK_RELOAD_KEY, 'abc')
    expect(shouldAutoReload(5, s)).toBe(true)
  })

  it('blocked storage → false', () => {
    const throwing = {
      getItem: () => {
        throw new Error('denied')
      },
      setItem: () => {
        throw new Error('denied')
      },
    }
    expect(shouldAutoReload(1, throwing)).toBe(false)
    expect(shouldAutoReload(1, null)).toBe(false)
  })
})
