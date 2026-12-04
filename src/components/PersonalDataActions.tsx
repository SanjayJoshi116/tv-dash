import { useRef, type ChangeEvent } from 'react'
import { Button, Popconfirm, Space, Typography, message } from 'antd'
import { DeleteOutlined, DownloadOutlined, UploadOutlined } from '@ant-design/icons'
import { usePersonal } from '../context/usePersonal'
import { exportPersonal, parsePersonalExport } from '../utils/personal'
import { downloadBlob } from '../utils/download'
import { exportFileName } from '../utils/exportData'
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

  const onExport = () => {
    const now = new Date()
    downloadBlob(
      exportFileName('personal', now),
      'application/json',
      JSON.stringify(exportPersonal(entries, now), null, 2)
    )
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
    const { added, updated } = await importData(parsed.data)
    messageApi.success(`Imported ${file.name}: ${added} added, ${updated} updated`)
  }

  return (
    <Space direction="vertical" size={6}>
      {holder}
      <Text type="secondary" style={{ fontSize: FONT.small }}>
        Your notes · {showCount(count)} (this browser only)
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
