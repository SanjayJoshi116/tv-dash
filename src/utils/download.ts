// Saves text as a file: a Blob URL we create (never a URL built from data) on a temporary
// <a download>, clicked, then revoked well after the click. Safari / older Firefox read the blob
// asynchronously after click() returns — revoking on the next tick fails or empties the download
// (FileSaver.js waits ~40s for the same reason).
export const REVOKE_DELAY_MS = 40_000

export function downloadBlob(name: string, type: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.style.display = 'none'
  document.body.appendChild(a)
  try {
    a.click()
  } finally {
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), REVOKE_DELAY_MS)
  }
}
