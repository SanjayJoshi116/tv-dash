import { describe, it, expect } from 'vitest'
import { describeDataError, errorCause, httpStatusLine, HttpError } from './dataError'

describe('httpStatusLine', () => {
  it('uses the server status text when there is one', () => {
    expect(httpStatusLine(500, 'Oops')).toBe('HTTP 500 Oops')
  })

  it('falls back to the standard phrase for an empty status text (HTTP/2)', () => {
    expect(httpStatusLine(404, '')).toBe('HTTP 404 Not Found')
    expect(httpStatusLine(503, '  ')).toBe('HTTP 503 Service Unavailable')
  })

  it('shows only the code for an unknown status, never a trailing colon', () => {
    expect(httpStatusLine(599, '')).toBe('HTTP 599')
  })

  it('HttpError carries the status', () => {
    const e = new HttpError(404, '')
    expect(e.status).toBe(404)
    expect(e.message).toBe('HTTP 404 Not Found')
  })
})

describe('describeDataError', () => {
  it('404 → not found, with how to provide the file', () => {
    const d = describeDataError({ kind: 'http', status: 404, message: 'HTTP 404 Not Found' })
    expect(d.title).toBe('Data file not found')
    expect(d.description).toContain('public/')
    expect(d.description).toContain('series-search.py')
    expect(d.action).toBe('open-file')
  })

  it('other http → server error with the status line', () => {
    const d = describeDataError({ kind: 'http', status: 500, message: 'HTTP 500 Internal Server Error' })
    expect(d.title).toBe('Server error')
    expect(d.action).toBeUndefined()
    expect(d.description).toContain('HTTP 500 Internal Server Error')
  })

  it('timeout → no response within the limit, no missing-file hint', () => {
    const d = describeDataError({ kind: 'timeout', message: 'x' })
    expect(d.description).toContain('10 seconds')
    expect(d.description).not.toContain('public/')
  })

  it('network and parse keep the underlying message', () => {
    expect(describeDataError({ kind: 'network', message: 'Failed to fetch' })).toEqual({
      title: "Couldn't reach the server", description: 'Failed to fetch',
    })
    expect(describeDataError({ kind: 'parse', message: 'CSV missing required columns: TV ID' }).description)
      .toBe('CSV missing required columns: TV ID')
  })
})

it('errorCause names the kind and the http status', () => {
  expect(errorCause({ kind: 'http', status: 500, message: '' })).toBe('Cause: http 500')
  expect(errorCause({ kind: 'timeout', message: '' })).toBe('Cause: timeout')
})
