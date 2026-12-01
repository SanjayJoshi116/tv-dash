import { Spin } from 'antd'

interface Props {
  tip?: string
}

// Generic spinner (DataGate's default fallback). `delay`: invisible for loads under 200ms, so a
// fast CSV load never flashes it. Page skeletons don't use this.
export const LOADING_DELAY_MS = 200

export function LoadingState({ tip = 'Loading...' }: Props) {
  return (
    <div style={{ textAlign: 'center', padding: 64 }}>
      <Spin size="large" tip={tip} delay={LOADING_DELAY_MS}>
        <div style={{ minHeight: 120 }} />
      </Spin>
    </div>
  )
}
