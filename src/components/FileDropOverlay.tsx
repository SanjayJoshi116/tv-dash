import { useEffect, useState } from 'react'
import { message } from 'antd'
import { useTheme } from '../ThemeContext'
import type { OpenFileResult } from '../context/useTvDataContext'
import { announceOpen, csvFromTransfer } from '../utils/dataSourceEvents'
// A drop aimed at a text field is the field's (search box, notes…), never a CSV to open
import { isTypingTarget } from '../hooks/useHotkeys'
import { withAlpha } from '../utils/color'

interface Props {
  openFile: (file: File) => Promise<OpenFileResult>
}

const typesOf = (e: DragEvent) => Array.from(e.dataTransfer?.types ?? [])

// Drop a CSV anywhere on the window to open it (same path as the Data panel's picker) — a file, or
// CSV text dragged in from another app (opened as "Pasted CSV"). Shown only while such a drag is over
// the window; the browser's default (navigating to the file) is prevented. Text dragged within the
// page (a selection, a link) and drops on a text field are left alone. A depth counter: dragenter /
// dragleave fire for every child element crossed.
export function FileDropOverlay({ openFile }: Props) {
  const theme = useTheme()
  const [active, setActive] = useState(false)
  const [messageApi, holder] = message.useMessage()

  useEffect(() => {
    let depth = 0
    // A drag that started in this page (its own text / links) — never a CSV to open
    let internal = false
    const carries = (e: DragEvent) => {
      const types = typesOf(e)
      if (types.includes('Files')) return true
      return !internal && types.includes('text/plain') && !isTypingTarget(e.target)
    }
    const start = () => {
      internal = true
    }
    const end = () => {
      internal = false
    }
    const enter = (e: DragEvent) => {
      if (!carries(e)) return
      e.preventDefault()
      depth++
      setActive(true)
    }
    const over = (e: DragEvent) => {
      if (carries(e)) e.preventDefault()
    }
    const leave = (e: DragEvent) => {
      if (!carries(e)) return
      depth = Math.max(0, depth - 1)
      if (depth === 0) setActive(false)
    }
    const drop = (e: DragEvent) => {
      if (!carries(e)) return
      e.preventDefault()
      depth = 0
      setActive(false)
      const file = csvFromTransfer(e.dataTransfer)
      if (file) void openFile(file).then((res) => announceOpen(messageApi, res))
    }
    window.addEventListener('dragstart', start)
    window.addEventListener('dragend', end)
    window.addEventListener('dragenter', enter)
    window.addEventListener('dragover', over)
    window.addEventListener('dragleave', leave)
    window.addEventListener('drop', drop)
    return () => {
      window.removeEventListener('dragstart', start)
      window.removeEventListener('dragend', end)
      window.removeEventListener('dragenter', enter)
      window.removeEventListener('dragover', over)
      window.removeEventListener('dragleave', leave)
      window.removeEventListener('drop', drop)
    }
  }, [openFile, messageApi])

  return (
    <>
      {holder}
      {active && (
        <div
          id="file-drop-overlay"
          role="status"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 2000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: withAlpha(theme.contentBg, 0.8),
            border: `3px dashed ${theme.token.colorPrimary}`,
            color: theme.chartText,
            fontSize: 20, // overlay headline (one-off)
            pointerEvents: 'none',
          }}
        >
          Drop a CSV file (or CSV text) to open it
        </div>
      )}
    </>
  )
}
