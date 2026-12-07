import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { Button, Popconfirm, Space, Typography, message } from 'antd'
import { DeleteOutlined, DownloadOutlined, UploadOutlined } from '@ant-design/icons'
import { usePersonal } from '../context/usePersonal'
import {
  backupLabel,
  backupStatus,
  parseBackupRecord,
  parsePersonalExport,
} from '../utils/personal'
import { downloadPersonalExport, readBackupRecord } from '../utils/personalBackup'
import { isPersisted, requestPersist } from '../utils/storagePersistence'
import { subscribePersonalBackup } from '../utils/settings'
import { showCount } from '../utils/derive'
import { FONT } from '../constants/layout'

const { Text } = Typography

// The Data panel's personal-data section: export (JSON), import (merge — the newer edit of each show
// wins), delete everything. Reads the personal context itself (one of the documented exceptions):
// it lives inside the header popover, and lifting it into AppLayout would re-render the shell on
// every edit.
export function PersonalDataActions() {
  const { entries, importData, clearAll } = usePersonal()
  const inputRef = useRef<HTMLInputElement>(null)
  const [messageApi, holder] = message.useMessage()
  const count = Object.keys(entries).length
  // Another tab's export arrives by the subscription; this section's own writes (export, import,
  // delete) re-read it; the provider's (the reminder's export, the first edit's persist request)
  // are picked up at the next opening — DataSourceButton remounts this per opening
  const [record, setRecord] = useState(readBackupRecord)
  useEffect(() => subscribePersonalBackup((raw) => setRecord(parseBackupRecord(raw))), [])
  // Read when the panel opens; "today" is measured from then
  const [now] = useState(() => Date.now())
  // undefined = still asking; null = the browser can't tell
  const [persisted, setPersisted] = useState<boolean | null | undefined>(undefined)
  useEffect(() => {
    let active = true
    void isPersisted().then((v) => {
      if (active) setPersisted(v)
    })
    return () => {
      active = false
    }
  }, [])
  const status = backupStatus(entries, record, now)

  const onExport = () => {
    downloadPersonalExport(entries, new Date())
    setRecord(readBackupRecord())
  }
  const askPersist = async () => {
    const kept = await requestPersist()
    setPersisted(kept)
    if (kept === false) messageApi.info('The browser declined — keep exporting backups')
  }

  const onImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const parsed = parsePersonalExport(await file.text())
    if (!parsed.ok) {
      messageApi.error(`Couldn't import ${file.name}: ${parsed.reason}`)
      return
    }
    const { added, updated } = await importData(parsed.data, parsed.exportedAt)
    setRecord(readBackupRecord())
    messageApi.success(`Imported ${file.name}: ${added} added, ${updated} updated`)
  }

  return (
    <Space direction="vertical" size={6}>
      {holder}
      <Text type="secondary" style={{ fontSize: FONT.small }}>
        Your notes · {showCount(count)} (this browser only)
      </Text>
      {persisted === true && (
        <Text id="personal-persist-status" type="secondary" style={{ fontSize: FONT.small }}>
          Kept by the browser
        </Text>
      )}
      {persisted === false && (
        <Space wrap size={6}>
          <Text id="personal-persist-status" type="warning" style={{ fontSize: FONT.small }}>
            May be cleared — export a backup
          </Text>
          <Button id="personal-persist" size="small" onClick={() => void askPersist()}>
            Ask the browser to keep it
          </Button>
        </Space>
      )}
      <Text id="personal-backup-status" type="secondary" style={{ fontSize: FONT.small }}>
        {backupLabel(status, now)}
      </Text>
      <Space wrap>
        <Button
          id="personal-export"
          size="small"
          icon={<DownloadOutlined />}
          disabled={count === 0}
          onClick={onExport}
        >
          Export my notes
        </Button>
        <Button
          id="personal-import"
          size="small"
          icon={<UploadOutlined />}
          onClick={() => inputRef.current?.click()}
        >
          Import
        </Button>
        <Popconfirm
          title="Delete all your notes?"
          description="Favorites, your ratings, dropped marks and notes for every show. This can't be undone."
          okText="Delete"
          okButtonProps={{ danger: true, id: 'personal-delete-confirm' }}
          onConfirm={async () => {
            await clearAll()
            setRecord(readBackupRecord())
            messageApi.success('Your notes were deleted')
          }}
          disabled={count === 0}
        >
          <Button
            id="personal-delete"
            size="small"
            danger
            icon={<DeleteOutlined />}
            disabled={count === 0}
          >
            Delete my notes…
          </Button>
        </Popconfirm>
      </Space>
      <input
        ref={inputRef}
        id="personal-import-file"
        name="personal-import-file"
        type="file"
        accept=".json,application/json"
        aria-label="Notes export file"
        style={{ display: 'none' }}
        onChange={(e) => void onImport(e)}
      />
    </Space>
  )
}
