// Tabs agree on the data source: one tab's source choices (a file opened, back to the site's data)
// and newly saved site texts are announced on a BroadcastChannel; the other tabs' stores offer to
// follow (source) or adopt the saved copy (site text). Messages carry no CSV content — only what
// happened, a file name and timestamps — and what arrives is untrusted (validated by isDataMessage).
// No-op where BroadcastChannel doesn't exist.

export const DATA_CHANNEL = 'tvdash-data'

export type DataMessage =
  // A file was opened and is now the remembered local file (rememberLocalFile resolved true)
  | { v: 1; type: 'local-opened'; name: string; openedAt: number }
  // Back to the site's data: the remembered local file is gone
  | { v: 1; type: 'site-chosen' }
  // A new text of the site's CSV is the saved copy (writeCachedCsv resolved true)
  | { v: 1; type: 'site-saved'; savedAt: number }

const isTime = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0

export function isDataMessage(x: unknown): x is DataMessage {
  if (typeof x !== 'object' || x === null) return false
  const m = x as Record<string, unknown>
  if (m.v !== 1) return false
  switch (m.type) {
    case 'local-opened':
      return typeof m.name === 'string' && m.name.length > 0 && isTime(m.openedAt)
    case 'site-chosen':
      return true
    case 'site-saved':
      return isTime(m.savedAt)
    default:
      return false
  }
}

export interface DataChannel {
  post: (message: DataMessage) => void
  close: () => void
}

const NO_CHANNEL: DataChannel = { post: () => undefined, close: () => undefined }

// A BroadcastChannel never delivers a message to the object that posted it, so a tab doesn't hear
// its own announcements (no tab id needed)
export function openDataChannel(onMessage: (message: DataMessage) => void): DataChannel {
  if (typeof BroadcastChannel === 'undefined') return NO_CHANNEL
  let channel: BroadcastChannel
  try {
    channel = new BroadcastChannel(DATA_CHANNEL)
  } catch {
    return NO_CHANNEL
  }
  channel.onmessage = (e: MessageEvent) => {
    if (isDataMessage(e.data)) onMessage(e.data)
  }
  let closed = false
  return {
    post: (message) => {
      if (closed) return
      try {
        channel.postMessage(message)
      } catch {
        // A channel closed under us (the page is going away): nothing to announce
      }
    },
    close: () => {
      if (closed) return
      closed = true
      channel.close()
    },
  }
}
