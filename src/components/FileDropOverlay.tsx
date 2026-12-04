import { useEffect, useState } from 'react'
import { message } from 'antd'
import { useTheme } from '../ThemeContext'
import type { OpenFileResult } from '../context/useTvDataContext'
import { announceOpen, isCsvFile } from '../utils/dataSourceEvents'
import { withAlpha } from '../utils/color'

interface Props {
  openFile: (file: File) => Promise<OpenFileResult>
}

const carriesFiles = (e: DragEvent) => Array.from(e.dataTransfer?.types ?? []).includes('Files')

// Drop a CSV anywhere on the window to open it (same path as the Data panel's picker). Shown only
// while files are dragged over the window; the browser's default (navigating to the file) is
// prevented. A depth counter: dragenter / dragleave fire for every child element crossed.
export function FileDropOverlay({ openFile }: Props) {
  const theme = useTheme()
  const [active, setActive] = useState(false)
  const [messageApi, holder] = message.useMessage()

  useEffect(() => {
    let depth = 0
    const enter = (e: DragEvent) => {
      if (!carriesFiles(e)) return
      e.preventDefault()
      depth++
      setActive(true)
    }
    const over = (e: DragEvent) => {
      if (carriesFiles(e)) e.preventDefault()
    }
    const leave = (e: DragEvent) => {
      if (!carriesFiles(e)) return
      depth = Math.max(0, depth - 1)
      if (depth === 0) setActive(false)
    }
    const drop = (e: DragEvent) => {
      if (!carriesFiles(e)) return
      e.preventDefault()
      depth = 0
      setActive(false)
      const files = Array.from(e.dataTransfer?.files ?? [])
      const file = files.find(isCsvFile) ?? files[0]
      if (file) void openFile(file).then((res) => announceOpen(messageApi, res))
    }
    window.addEventListener('dragenter', enter)
    window.addEventListener('dragover', over)
    window.addEventListener('dragleave', leave)
    window.addEventListener('drop', drop)
    return () => {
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
          Drop a CSV file to open it
        </div>
      )}
    </>
  )
}
