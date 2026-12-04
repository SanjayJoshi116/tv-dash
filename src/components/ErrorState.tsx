import type { ReactNode } from 'react'
import { Alert, Button, Space } from 'antd'
import { useCopyToClipboard } from '../hooks/useCopyToClipboard'

interface Props {
  message: string
  description?: string
  onRetry: () => void
  // Extra buttons after Retry (e.g. Go to Dashboard)
  actions?: ReactNode
  // Offer "Copy details" (title + description as text) — off e.g. for the offline message
  copyable?: boolean
  // What Copy details copies — default title + description
  copyText?: string
}

// The shared error message: Retry, optional extra actions, optional Copy details
export function ErrorState({
  message,
  description,
  onRetry,
  actions,
  copyable = false,
  copyText,
}: Props) {
  const { copy, holder } = useCopyToClipboard()
  return (
    <>
      {holder}
      <Alert
        type="error"
        message={message}
        description={description}
        showIcon
        action={
          <Space direction="vertical" size={4} align="end">
            <Button size="small" onClick={onRetry}>
              Retry
            </Button>
            {actions}
            {copyable && (
              <Button
                size="small"
                type="text"
                onClick={() =>
                  copy(copyText ?? (description ? `${message}\n${description}` : message))
                }
              >
                Copy details
              </Button>
            )}
          </Space>
        }
      />
    </>
  )
}
