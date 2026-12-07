import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { useOnVisible } from '../hooks/useOnVisible'
import { copyWithToast } from '../hooks/useCopyToClipboard'
import { isTypingTarget } from '../hooks/useHotkeys'
import { Badge, Button, Divider, Popover, Space, Typography, message } from 'antd'
import {
  DatabaseOutlined,
  FolderOpenOutlined,
  CloudServerOutlined,
  CopyOutlined,
  LinkOutlined,
} from '@ant-design/icons'
import type {
  DataSource,
  LastChange,
  LaunchFailure,
  LocalPhase,
  LocalRefreshResult,
  OpenFileResult,
} from '../context/useTvDataContext'
import {
  announceOpen,
  canFollowFiles,
  csvFromTransfer,
  onOpenFileRequest,
} from '../utils/dataSourceEvents'
import { describeChange, formatBytes, relativeTime } from '../utils/format'
import { CSV_FILE } from '../constants/csvFile'
import { PersonalDataActions } from './PersonalDataActions'
import { FONT } from '../constants/layout'
import { TIMING } from '../constants/motion'
import type { RecentFile } from '../utils/csvCache'

const noop = () => {}
const noOpen = (): Promise<OpenFileResult> =>
  Promise.resolve({ status: 'failed', name: '', reason: 'not available' })
// The antd message key of the Undo offer (one at a time)
const UNDO_KEY = 'data-source-undo'

const { Text } = Typography

// What the Data panel says about a local file, by its phase
const LOCAL_PHASE_TEXT: Record<LocalPhase, string> = {
  following: 'Updates when the file changes',
  'needs-permission': 'Showing the saved copy — reconnect to follow the file',
  ready: 'Copy — use Open again to update',
}

interface Props {
  source: DataSource
  opening: boolean
  openFile: (file: File, handle?: FileSystemFileHandle) => Promise<OpenFileResult>
  switchToSiteData: () => void
  // The Undo offer after switching to the site's data: closed → forget the file; Undo → back to it
  confirmForget?: () => void
  undoSwitch?: () => void
  // The last local files opened (newest first) and how to reopen one
  recentFiles?: readonly RecentFile[]
  openRecent?: (id: number) => Promise<OpenFileResult>
  refreshLocal: () => Promise<LocalRefreshResult>
  reconnect: () => Promise<LocalRefreshResult>
  // What the last reload of the same source changed — a followed file's update is announced from
  // here, whoever started the re-read (tab return, Reconnect, the live file watch)
  lastChange?: LastChange | null
  // A file opened from the OS that couldn't be used — announced once
  launchFailed?: LaunchFailure | null
  // The diagnostics text for a bug report (no show data, titles, TV IDs or file names)
  diagnostics?: () => string
}

// Header "Data": what the dashboard is showing (the site's CSV, an opened file, demo data) and the
// controls to open a CSV from disk or go back to the site's data. Owns the one hidden file input;
// the not-found error screen reaches it through requestOpenFile().
export function DataSourceButton({
  source,
  opening,
  openFile,
  switchToSiteData,
  confirmForget = noop,
  undoSwitch = noop,
  recentFiles = [],
  openRecent = noOpen,
  refreshLocal,
  reconnect,
  lastChange = null,
  launchFailed = null,
  diagnostics,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  // When the panel opened — the "loaded 5 minutes ago" age (no ticking timer)
  const [now, setNow] = useState(() => Date.now())
  const [messageApi, holder] = message.useMessage()

  // Where supported, the File System Access picker (a handle → the file is followed); otherwise,
  // or if it fails for another reason than a cancel, the hidden input. Called inside a click.
  const pick = async () => {
    const showPicker = window.showOpenFilePicker
    if (!canFollowFiles() || !showPicker) {
      inputRef.current?.click()
      return
    }
    let handle: FileSystemFileHandle | undefined
    try {
      ;[handle] = await showPicker({
        types: [{ description: 'CSV', accept: { 'text/csv': ['.csv'] } }],
      })
    } catch (err) {
      if ((err as { name?: string })?.name !== 'AbortError') inputRef.current?.click()
      return
    }
    // The picker resolves with at least one handle (or throws on cancel)
    if (!handle) return
    setOpen(false)
    try {
      announceOpen(messageApi, await openFile(await handle.getFile(), handle))
    } catch {
      messageApi.error(`Couldn't use ${handle.name}: it couldn't be read`)
    }
  }
  const pickRef = useRef(pick)
  useEffect(() => {
    pickRef.current = pick
  })

  // Synchronous start: still inside the caller's user activation
  useEffect(() => onOpenFileRequest(() => void pickRef.current()), [])

  // While the panel is open, a paste (Ctrl+V — a paste event, not a key listener: the browser decides
  // what a paste is) of CSV text or a copied CSV file opens it, like a picked file. A paste into a
  // text field stays the field's.
  useEffect(() => {
    if (!open) return
    const onPaste = (e: ClipboardEvent) => {
      if (isTypingTarget(e.target)) return
      const file = csvFromTransfer(e.clipboardData)
      if (!file) return
      e.preventDefault()
      setOpen(false)
      void openFile(file).then((res) => announceOpen(messageApi, res))
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [open, openFile, messageApi])

  // A followed file's update (any re-read: tab return, Reconnect, the live file watch, a held
  // re-read loaded anyway) — announced once per published change
  const fileName = source.kind === 'local' ? source.name : ''
  const lastChangeSeen = useRef(lastChange)
  useEffect(() => {
    if (lastChange === lastChangeSeen.current) return
    lastChangeSeen.current = lastChange
    if (lastChange?.origin === 'local' && fileName)
      messageApi.success(`Updated from ${fileName} · ${describeChange(lastChange.change)}`)
  }, [lastChange, fileName, messageApi])

  // A file opened from the OS (file handler) that couldn't be used: why, once per failure
  const launchFailedSeen = useRef<LaunchFailure | null>(null)
  useEffect(() => {
    if (!launchFailed || launchFailed === launchFailedSeen.current) return
    launchFailedSeen.current = launchFailed
    announceOpen(messageApi, { status: 'failed', ...launchFailed })
  }, [launchFailed, messageApi])

  // The outcome of re-reading a followed file: failures here (an update is announced above)
  const announceRefresh = (r: LocalRefreshResult) => {
    if (r.kind === 'opened') {
      const res = r.result
      switch (res.status) {
        case 'opened':
          break
        case 'failed':
        case 'superseded':
        case 'held':
          announceOpen(messageApi, res)
          break
        default: {
          const unknown: never = res
          return unknown
        }
      }
    } else if (r.kind === 'unavailable') {
      messageApi.error(`Couldn't read ${fileName}: ${r.reason}`)
    }
  }

  // Back to the tab → re-read a followed file if it changed on disk
  useOnVisible(() => void refreshLocal().then(announceRefresh))

  const onPick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    // Reset so the same file can be picked again ("Open again" after editing it)
    e.target.value = ''
    if (!file) return
    setOpen(false)
    announceOpen(messageApi, await openFile(file))
  }

  // "Use the site's data" can be undone while this offer shows (hovering keeps it); it closing —
  // timed out or after Undo — confirms the forget, which then does nothing after an Undo
  const offerUndo = () => {
    const name = fileName
    messageApi.open({
      key: UNDO_KEY,
      type: 'info',
      duration: TIMING.undoSwitch / 1000,
      content: (
        <span>
          {"Showing the site's data"}
          {name ? ` — ${name} will be forgotten` : ''}{' '}
          <Button
            id="data-source-undo"
            type="link"
            size="small"
            onClick={() => {
              undoSwitch()
              messageApi.destroy(UNDO_KEY)
            }}
          >
            Undo
          </Button>
        </span>
      ),
      onClose: confirmForget,
    })
  }

  // Reopen a file from the Recent list (inside the click: a kept handle may ask for permission)
  const reopen = async (id: number) => {
    setOpen(false)
    announceOpen(messageApi, await openRecent(id))
  }
  // The file in use isn't listed again
  const recent = recentFiles.filter(
    (f) => !(source.kind === 'local' && f.name === source.name && f.openedAt === source.openedAt)
  )

  const local = source.kind !== 'site'
  const description =
    source.kind === 'local'
      ? `${source.name} · ${formatBytes(source.size)} · loaded ${relativeTime(source.openedAt, now)}`
      : source.kind === 'demo'
        ? 'Demo data (this visit only)'
        : `The site's ${CSV_FILE}`

  const panel = (
    <Space direction="vertical" size={8} style={{ maxWidth: 280 }}>
      <div>
        <Text type="secondary" style={{ fontSize: FONT.small }}>
          Showing
        </Text>
        <div id="data-source-current">{description}</div>
        {source.kind === 'local' && (
          <Text id="data-source-follow" type="secondary" style={{ fontSize: FONT.small }}>
            {LOCAL_PHASE_TEXT[source.phase]}
          </Text>
        )}
      </div>
      <Text type="secondary" style={{ fontSize: FONT.small }}>
        Files are read in your browser only — nothing is uploaded. While this panel is open, you can
        also paste CSV text.
      </Text>
      <Space wrap>
        {source.kind === 'local' && source.phase === 'needs-permission' && (
          <Button
            id="data-source-reconnect"
            size="small"
            type="primary"
            icon={<LinkOutlined />}
            onClick={() => void reconnect().then(announceRefresh)}
          >
            Reconnect to {source.name}
          </Button>
        )}
        <Button
          id="data-source-open"
          size="small"
          icon={<FolderOpenOutlined />}
          loading={opening}
          onClick={() => void pick()}
        >
          {source.kind === 'local' ? 'Open again' : 'Open CSV file…'}
        </Button>
        {local && (
          <Button
            id="data-source-site"
            size="small"
            icon={<CloudServerOutlined />}
            onClick={() => {
              setOpen(false)
              switchToSiteData()
              offerUndo()
            }}
          >
            {"Use the site's data"}
          </Button>
        )}
      </Space>
      {recent.length > 0 && (
        <div id="data-source-recent">
          <Text type="secondary" style={{ fontSize: FONT.small }}>
            Recent
          </Text>
          {recent.map((f) => (
            <div key={f.id}>
              <Button
                type="link"
                size="small"
                style={{ paddingInline: 0 }}
                aria-label={`Open ${f.name} again`}
                onClick={() => void reopen(f.id)}
              >
                {f.name}
              </Button>
              <Text type="secondary" style={{ fontSize: FONT.small }}>
                {` · ${formatBytes(f.size)} · ${relativeTime(f.openedAt, now)}`}
                {f.followable ? ' · followed' : ''}
              </Text>
            </div>
          ))}
        </div>
      )}
      <Divider style={{ margin: '4px 0' }} />
      {/* Remounted per opening: the Popover keeps its content mounted, and the backup record,
          "today" and the persistence state are read at mount */}
      <PersonalDataActions key={now} />
      {diagnostics && (
        <Button
          id="data-source-diagnostics"
          size="small"
          type="text"
          icon={<CopyOutlined />}
          onClick={() => void copyWithToast(messageApi, diagnostics())}
        >
          Copy diagnostics
        </Button>
      )}
    </Space>
  )

  return (
    <>
      {holder}
      <input
        ref={inputRef}
        id="data-source-file"
        name="data-source-file"
        type="file"
        accept=".csv,text/csv"
        aria-label="CSV file"
        style={{ display: 'none' }}
        onChange={(e) => void onPick(e)}
      />
      <Popover
        trigger="click"
        placement="bottomRight"
        title="Data"
        content={panel}
        open={open}
        onOpenChange={(o) => {
          setOpen(o)
          if (o) setNow(Date.now())
        }}
      >
        <Badge dot={local} offset={[-4, 4]}>
          <Button
            id="data-source"
            type="text"
            icon={<DatabaseOutlined />}
            loading={opening}
            aria-expanded={open}
            aria-label={local ? 'Data: local file in use' : 'Data'}
          />
        </Badge>
      </Popover>
    </>
  )
}
