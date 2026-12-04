import { describe, it, expect, vi } from 'vitest'
import type { MessageInstance } from 'antd/es/message/interface'
import { announceOpen } from './dataSourceEvents'

function fakeApi() {
  return { success: vi.fn(), warning: vi.fn(), error: vi.fn() }
}
const asApi = (api: ReturnType<typeof fakeApi>) => api as unknown as MessageInstance

describe('announceOpen', () => {
  it('an open overtaken by a newer choice says nothing', () => {
    const api = fakeApi()
    announceOpen(asApi(api), { status: 'superseded', name: 'old.csv' })
    expect(api.success).not.toHaveBeenCalled()
    expect(api.warning).not.toHaveBeenCalled()
    expect(api.error).not.toHaveBeenCalled()
  })

  it('a real failure still says why', () => {
    const api = fakeApi()
    announceOpen(asApi(api), {
      status: 'failed',
      name: 'big.csv',
      reason: 'it is larger than 20 MB',
    })
    expect(api.error).toHaveBeenCalledWith("Couldn't use big.csv: it is larger than 20 MB")
  })

  it('a success names the file and the show count; not remembered → a warning', () => {
    const api = fakeApi()
    announceOpen(asApi(api), { status: 'opened', name: 'mine.csv', shows: 3, remembered: true })
    expect(api.success).toHaveBeenCalledWith('Loaded mine.csv · 3 shows')
    announceOpen(asApi(api), { status: 'opened', name: 'mine.csv', shows: 1, remembered: false })
    expect(api.warning).toHaveBeenCalledWith(
      "Loaded mine.csv · 1 show — it couldn't be saved for your next visit"
    )
  })
})
