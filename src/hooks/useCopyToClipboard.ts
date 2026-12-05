import { message } from 'antd'
import type { MessageInstance } from 'antd/es/message/interface'

// Copy text with a "Copied" / "Copy failed" toast on `api` — for a component that already has a
// message holder (one holder per component: two collide on antd's "message-holder" key)
export async function copyWithToast(api: MessageInstance, text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text)
    api.success('Copied')
  } catch {
    api.error('Copy failed')
  }
}

// The same with its own holder (hook form of antd `message`, so it follows the ConfigProvider
// theme). Render `holder` once in the component. Shared by ErrorState's Copy details and the CSV
// warning banner's Copy.
export function useCopyToClipboard() {
  const [messageApi, holder] = message.useMessage()
  const copy = (text: string) => copyWithToast(messageApi, text)
  return { copy, holder }
}
