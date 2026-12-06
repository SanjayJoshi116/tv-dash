// antd 5 on React 19 (v0.4.189): its official compat patch, before any antd code renders (wave
// effect + static methods; without it antd logs a "[antd: compatible]" console error)
import '@ant-design/v5-patch-for-react-19'
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import { RootErrorBoundary } from './components/RootErrorBoundary'
import { consumeResetParam } from './utils/settings'
import { deleteLegacyDataCache } from './utils/serviceWorker'
import { getAppTvDataStore } from './data/tvDataStore'
import { handleSkippedViewTransitions } from './utils/viewTransitions'

// An interrupted page transition is expected (a newer navigation): no unhandled AbortError
handleSkippedViewTransitions()

// `?reset` escape hatch: clear saved settings before anything reads them
consumeResetParam()
// The CSV copy older service workers kept (the app's own IndexedDB copy replaced it)
void deleteLegacyDataCache()
// Start loading the data now — after ?reset cleared the saved copy, before React renders
getAppTvDataStore().start()

const rootEl = document.getElementById('root')
if (!rootEl) throw new Error('#root element missing in index.html')

ReactDOM.createRoot(rootEl).render(
  <React.StrictMode>
    <RootErrorBoundary>
      <App />
    </RootErrorBoundary>
  </React.StrictMode>
)
