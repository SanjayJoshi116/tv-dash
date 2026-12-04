// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { REVOKE_DELAY_MS, downloadBlob } from './download'

// jsdom has no createObjectURL / revokeObjectURL: stub them on URL
let created: Blob[]
let revokeObjectURL: ReturnType<typeof vi.fn>

beforeEach(() => {
  vi.useFakeTimers()
  created = []
  revokeObjectURL = vi.fn()
  const createObjectURL = (b: Blob) => {
    created.push(b)
    return 'blob:test/1'
  }
  Object.assign(URL, { createObjectURL, revokeObjectURL })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('downloadBlob', () => {
  it('clicks a temporary <a download> on our Blob URL, then removes it and revokes the URL', () => {
    let inDomAtClick = false
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement
    ) {
      inDomAtClick = document.body.contains(this)
    })

    downloadBlob('tv-shows-2026-11-25.csv', 'text/csv;charset=utf-8', 'a,b\r\n1,2')

    expect(click).toHaveBeenCalledTimes(1)
    expect(inDomAtClick).toBe(true)
    const a = click.mock.contexts[0] as HTMLAnchorElement
    expect(a.getAttribute('href')).toBe('blob:test/1')
    expect(a.download).toBe('tv-shows-2026-11-25.csv')
    expect(document.body.contains(a)).toBe(false)

    expect(created).toHaveLength(1)
    expect(created[0]!.type).toBe('text/csv;charset=utf-8')
    // Blob#text() isn't in every jsdom version: the byte size pins the content length
    expect(created[0]!.size).toBe('a,b\r\n1,2'.length)

    // Revoked only long after the click: Safari reads the blob asynchronously
    expect(revokeObjectURL).not.toHaveBeenCalled()
    vi.advanceTimersByTime(REVOKE_DELAY_MS - 1)
    expect(revokeObjectURL).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:test/1')
  })

  it('still cleans up when the click throws', () => {
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(() => downloadBlob('x.json', 'application/json', '{}')).toThrow('blocked')
    expect(document.querySelectorAll('a')).toHaveLength(0)
    vi.runAllTimers()
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:test/1')
  })
})
