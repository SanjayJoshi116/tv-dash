import { Spin } from 'antd'
import { TIMING } from '../constants/motion'

interface Props {
  tip?: string | undefined
}

// Generic spinner (DataGate's default fallback). `delay` (TIMING.loadingDelay): invisible for short
// loads, so a fast CSV load never flashes it. Page skeletons don't use this.

export function LoadingState({ tip = 'Loading...' }: Props) {
  return (
    <div style={{ textAlign: 'center', padding: 64 }}>
      <Spin size="large" tip={tip} delay={TIMING.loadingDelay}>
        <div style={{ minHeight: 120 }} />
      </Spin>
    </div>
  )
}
