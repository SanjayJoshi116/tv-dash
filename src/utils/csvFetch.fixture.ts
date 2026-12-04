import { vi } from 'vitest'

// Shared fakes for the data-layer tests (csvFetch, csvResource, the TV data store)

// What fetchText reads of a response — a plain object, so a 304 / 404 needs no body rules
export interface FakeResponse {
  ok: boolean
  status: number
  statusText: string
  headers: Headers
  text: () => Promise<string>
}

const DEFAULT_STATUS_TEXT: Record<number, string> = { 200: 'OK', 304: 'Not Modified' }

export function fakeResponse(
  body = '',
  {
    status = 200,
    statusText,
    headers = {},
  }: { status?: number; statusText?: string; headers?: Record<string, string> } = {}
): FakeResponse {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: statusText ?? DEFAULT_STATUS_TEXT[status] ?? '',
    headers: new Headers(headers),
    text: () => Promise.resolve(body),
  }
}

export const notModified = () => fakeResponse('', { status: 304 })

// A promise settled by the test — for racing a slow request (or file read) against a newer one
export function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

// A fake global fetch answering with `responses` in order (a promise = answered when it settles);
// the vi.fn records every request (url + RequestInit). Undo with vi.unstubAllGlobals().
export function stubFetch(...responses: (FakeResponse | Promise<FakeResponse>)[]) {
  const fn = vi.fn()
  responses.forEach((r) => fn.mockReturnValueOnce(Promise.resolve(r)))
  vi.stubGlobal('fetch', fn)
  return fn
}

// The RequestInit of the `i`-th recorded request
export const requestInit = (fn: ReturnType<typeof vi.fn>, i: number) =>
  fn.mock.calls[i]![1] as RequestInit

// A fetch that never answers on its own — it rejects when its signal aborts (timeouts)
export function stubHangingFetch() {
  const fn = vi.fn(
    (_url: string, { signal }: { signal: AbortSignal }) =>
      new Promise((_, reject) =>
        signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))
      )
  )
  vi.stubGlobal('fetch', fn)
  return fn
}
