import { afterEach, describe, expect, it, vi } from 'vitest'
import { isPersisted, requestPersist } from './storagePersistence'

afterEach(() => vi.unstubAllGlobals())

const stubStorage = (storage: unknown) => vi.stubGlobal('navigator', { storage })

describe('storagePersistence', () => {
  it('passes the browser answer through', async () => {
    stubStorage({ persisted: async () => true, persist: async () => false })
    expect(await isPersisted()).toBe(true)
    expect(await requestPersist()).toBe(false)
  })

  it('no API → null', async () => {
    stubStorage(undefined)
    expect(await isPersisted()).toBeNull()
    expect(await requestPersist()).toBeNull()
    vi.stubGlobal('navigator', undefined)
    expect(await isPersisted()).toBeNull()
    expect(await requestPersist()).toBeNull()
  })

  it('never throws: a rejection or a throw → null', async () => {
    stubStorage({
      persisted: () => Promise.reject(new Error('denied')),
      persist: () => {
        throw new Error('boom')
      },
    })
    expect(await isPersisted()).toBeNull()
    expect(await requestPersist()).toBeNull()
  })
})
