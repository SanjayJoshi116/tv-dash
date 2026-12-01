import { message } from 'antd'

// Copy text with a "Copied" / "Copy failed" toast (hook form of antd `message`, so it follows the
// ConfigProvider theme). Render `holder` once in the component. Shared by ErrorState's Copy details
// and the CSV warning banner's Copy.
export function useCopyToClipboard() {
  const [messageApi, holder] = message.useMessage()
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      messageApi.success('Copied')
    } catch {
      messageApi.error('Copy failed')
    }
  }
  return { copy, holder }
}
