import { describe, it, expect, vi, afterEach } from 'vitest'
import { conditionalHeaders, fetchText } from './csvFetch'
import { HttpError } from './dataError'
import { fakeResponse, notModified, stubFetch } from './csvFetch.fixture'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('fetchText', () => {
  it('a 200 → the text and the validators', async () => {
    const fn = stubFetch(
      fakeResponse('TV ID,Name', {
        headers: { ETag: '"v1"', 'Last-Modified': 'Tue, 01 Dec 2026 10:00:00 GMT' },
      })
    )
    const signal = new AbortController().signal
    expect(await fetchText('/x.csv', signal, { cache: 'no-cache' })).toEqual({
      kind: 'text',
      text: 'TV ID,Name',
      validators: { etag: '"v1"', lastModified: 'Tue, 01 Dec 2026 10:00:00 GMT' },
    })
    expect(fn).toHaveBeenCalledWith('/x.csv', { cache: 'no-cache', signal })
  })

  it('no validator headers → nulls', async () => {
    stubFetch(fakeResponse('TV ID,Name'))
    expect(await fetchText('/x.csv', new AbortController().signal)).toMatchObject({
      validators: { etag: null, lastModified: null },
    })
  })

  it('a 304 → not modified', async () => {
    stubFetch(notModified())
    expect(await fetchText('/x.csv', new AbortController().signal)).toEqual({
      kind: 'not-modified',
    })
  })

  it('a 404 → HttpError 404', async () => {
    stubFetch(fakeResponse('', { status: 404 }))
    await expect(fetchText('/x.csv', new AbortController().signal)).rejects.toMatchObject({
      status: 404,
      webPage: false,
    })
  })

  it('a web page → a "not found" HttpError marked as a web page', async () => {
    stubFetch(fakeResponse('<!doctype html><html></html>'))
    const err = await fetchText('/x.csv', new AbortController().signal).catch((e) => e)
    expect(err).toBeInstanceOf(HttpError)
    expect(err).toMatchObject({ status: 404, webPage: true })
  })
})

describe('conditionalHeaders', () => {
  it('sends the validators we have, nothing otherwise', () => {
    expect(conditionalHeaders({ etag: '"v1"', lastModified: 'D' })).toEqual({
      'If-None-Match': '"v1"',
      'If-Modified-Since': 'D',
    })
    expect(conditionalHeaders({ etag: '"v1"', lastModified: null })).toEqual({
      'If-None-Match': '"v1"',
    })
    expect(conditionalHeaders(null)).toEqual({})
  })
})
