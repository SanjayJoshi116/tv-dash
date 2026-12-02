import { useEffect, useRef } from 'react'

// Calls `callback` (its latest version) whenever the tab becomes visible again. Subscribes once.
export function useOnVisible(callback: () => void) {
  const latest = useRef(callback)
  useEffect(() => {
    latest.current = callback
  })

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'visible') latest.current()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])
}
