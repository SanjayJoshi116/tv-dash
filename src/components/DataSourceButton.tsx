import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { useOnVisible } from '../hooks/useOnVisible'
import { Badge, Button, Divider, Popover, Space, Typography, message } from 'antd'
import {
  DatabaseOutlined,
  FolderOpenOutlined,
  CloudServerOutlined,
  LinkOutlined,
} from '@ant-design/icons'
import type {
  DataSource,
  LastChange,
  LocalRefreshResult,
  OpenFileResult,
} from '../context/useTvDataContext'
import { announceOpen, canFollowFiles, onOpenFileRequest } from '../utils/dataSourceEvents'
import { describeChange, formatBytes, relativeTime } from '../utils/format'
import { CSV_FILE } from '../constants/csvFile'
import { PersonalDataActions } from './PersonalDataActions'
import { FONT } from '../constants/layout'

const { Text } = Typography

interface Props {
  source: DataSource
  opening: boolean
  openFile: (file: File, handle?: FileSystemFileHandle) => Promise<OpenFileResult>
  switchToSiteData: () => void
  refreshLocal: () => Promise<LocalRefreshResult>
  reconnect: () => Promise<LocalRefreshResult>
  // What the last reload of the same source changed — a followed file's update is announced from
  // here, whoever started the re-read (tab return, Reconnect, the live file watch)
  lastChange?: LastChange | null
}

// Header "Data": what the dashboard is showing (the site's CSV, an opened file, demo data) and the
// controls to open a CSV from disk or go back to the site's data. Owns the one hidden file input;
// the not-found error screen reaches it through requestOpenFile().
export function DataSourceButton({
  source,
  opening,
  openFile,
  switchToSiteData,
  refreshLocal,
  reconnect,
  lastChange = null,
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
            {source.follow === 'active'
              ? 'Updates when the file changes'
              : source.follow === 'needs-permission'
                ? 'Showing the saved copy — reconnect to follow the file'
                : 'Copy — use Open again to update'}
          </Text>
        )}
      </div>
      <Text type="secondary" style={{ fontSize: FONT.small }}>
        Files are read in your browser only — nothing is uploaded.
      </Text>
      <Space wrap>
        {source.kind === 'local' && source.follow === 'needs-permission' && (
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
            }}
          >
            {"Use the site's data"}
          </Button>
        )}
      </Space>
      <Divider style={{ margin: '4px 0' }} />
      <PersonalDataActions />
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
            aria-label={local ? 'Data: local file in use' : 'Data'}
          />
        </Badge>
      </Popover>
    </>
  )
}
