import { describe, it, expect, vi } from 'vitest'
import type { MessageInstance } from 'antd/es/message/interface'
import { PASTED_CSV_NAME, announceOpen, csvFromTransfer, tsvToCsv } from './dataSourceEvents'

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

describe("tsvToCsv (a spreadsheet's copy)", () => {
  it('tab-separated text becomes CSV, quoting cells that need it', () => {
    expect(tsvToCsv('TV ID\tName\tGenres\n1\tAlpha\tDrama, Crime')).toBe(
      'TV ID,Name,Genres\r\n1,Alpha,"Drama, Crime"'
    )
  })

  it('CSV (a comma in the first line) or text without a tab is left as it is', () => {
    const csvText = 'TV ID,Name\n1\todd,A'
    expect(tsvToCsv(csvText)).toBe(csvText)
    expect(tsvToCsv('just words')).toBe('just words')
  })
})

describe('csvFromTransfer (paste / drop)', () => {
  const transfer = (files: File[], text = '') =>
    ({
      files,
      getData: (type: string) => (type === 'text/plain' ? text : ''),
    }) as unknown as DataTransfer

  it('CSV text becomes a file named "Pasted CSV" with that text', async () => {
    const text = 'TV ID,Name\n1,A'
    const file = csvFromTransfer(transfer([], text))
    expect(file?.name).toBe(PASTED_CSV_NAME)
    expect(file?.type).toBe('text/csv')
    expect(await file?.text()).toBe(text)
  })

  it('a copied / dropped CSV file wins over text; any file if none looks like a CSV', () => {
    const csvFile = new File(['x'], 'shows.csv')
    const other = new File(['x'], 'notes.txt', { type: 'text/plain' })
    expect(csvFromTransfer(transfer([other, csvFile], 'text'))).toBe(csvFile)
    expect(csvFromTransfer(transfer([other]))).toBe(other)
  })

  it('nothing (or only blank text) → null', () => {
    expect(csvFromTransfer(null)).toBeNull()
    expect(csvFromTransfer(transfer([], '   \n'))).toBeNull()
  })
})
