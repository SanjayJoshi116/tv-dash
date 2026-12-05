import { describe, it, expect, vi, afterEach } from 'vitest'
import { canObserveFiles, observeFile } from './fileObserver'
import { fakeFileObserver } from './fileObserver.fixture'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

const handle = { kind: 'file', name: 'mine.csv' } as unknown as FileSystemFileHandle

describe('observeFile', () => {
  it('no FileSystemObserver → null (the tab-return re-read stays the only path)', () => {
    expect(canObserveFiles()).toBe(false)
    expect(observeFile(handle, vi.fn(), 500)).toBeNull()
  })

  it('change events are debounced into one call; stop() ends it', async () => {
    vi.useFakeTimers()
    const fake = fakeFileObserver()
    vi.stubGlobal('FileSystemObserver', fake.FileSystemObserver)
    expect(canObserveFiles()).toBe(true)
    const onChange = vi.fn()
    const stop = observeFile(handle, onChange, 500)
    expect(stop).not.toBeNull()
    expect(fake.observed()).toEqual([handle])
    fake.fire()
    fake.fire()
    await vi.advanceTimersByTimeAsync(300)
    fake.fire()
    await vi.advanceTimersByTimeAsync(499)
    expect(onChange).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(onChange).toHaveBeenCalledOnce()
    stop?.()
    expect(fake.observed()).toEqual([])
    fake.fire()
    await vi.advanceTimersByTimeAsync(1000)
    expect(onChange).toHaveBeenCalledOnce()
  })

  it('a pending change is dropped by stop()', async () => {
    vi.useFakeTimers()
    const fake = fakeFileObserver()
    vi.stubGlobal('FileSystemObserver', fake.FileSystemObserver)
    const onChange = vi.fn()
    const stop = observeFile(handle, onChange, 500)
    fake.fire()
    stop?.()
    await vi.advanceTimersByTimeAsync(1000)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('a refused observe() stops quietly', async () => {
    const fake = fakeFileObserver({ refuse: true })
    vi.stubGlobal('FileSystemObserver', fake.FileSystemObserver)
    observeFile(handle, vi.fn(), 500)
    await Promise.resolve()
    await Promise.resolve()
    expect(fake.disconnects()).toBe(1)
  })
})
