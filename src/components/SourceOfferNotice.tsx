import { Alert, Button, Space } from 'antd'
import type { SourceOffer } from '../context/useTvDataContext'
import { SECTION_GAP } from '../constants/layout'

interface Props {
  offer: SourceOffer
  accept: () => void
  dismiss: () => void
}

// What another tab did, and what accepting would do here
export function describeOffer(offer: SourceOffer): { message: string; description: string } {
  if (offer.kind === 'local')
    return {
      message: `Another tab switched to ${offer.name} — switch here too?`,
      description: 'This tab keeps its current data until you choose.',
    }
  return {
    message: "Another tab switched to the site's data — switch here too?",
    description: `${offer.forgotten} is no longer remembered: this tab keeps showing it until you switch or reload.`,
  }
}

// Shell-level: another tab of the app chose a different data source (utils/dataChannel.ts). Never
// switched to unasked — the data on screen stays until the user answers.
export function SourceOfferNotice({ offer, accept, dismiss }: Props) {
  const { message, description } = describeOffer(offer)
  return (
    <Alert
      id="source-offer-notice"
      type="info"
      showIcon
      role="status"
      style={{ marginBottom: SECTION_GAP }}
      message={message}
      description={description}
      action={
        <Space direction="vertical" size={4}>
          <Button size="small" type="primary" onClick={accept}>
            Switch
          </Button>
          <Button size="small" onClick={dismiss}>
            Not now
          </Button>
        </Space>
      }
    />
  )
}
