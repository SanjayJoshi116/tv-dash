import { describe, it, expect } from 'vitest'
import { normalizePath } from './pageTitle'

describe('normalizePath', () => {
  it('strips trailing slashes and lowercases; root stays /', () => {
    expect(normalizePath('/')).toBe('/')
    expect(normalizePath('//')).toBe('/')
    expect(normalizePath('/shows/')).toBe('/shows')
    expect(normalizePath('/Stats')).toBe('/stats')
  })
})
