import { defineConfig, devices } from '@playwright/test'
import { shared as base } from './playwright.config'

// `npm run screenshots` (local only, never in CI): retakes the README images (docs/screenshots/)
// from the demo build — the `build:demo` steps that change what's served (base `/tv-dash/`, the demo
// library; not `tsc -b` / copy-404), so no one's own library can leak into them. Its own outDir
// (dist-shots), never `dist/`, which a developer may be previewing. e2e/readme.shots.ts holds the shot table (a later visual-regression
// config can iterate the same table).
const PORT = 5399
export const SHOTS_BASE = '/tv-dash/'

export default defineConfig({
  ...base,
  testMatch: '*.shots.ts',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: 'list',
  use: { ...base.use, baseURL: `http://localhost:${PORT}` },
  projects: [
    {
      name: 'screenshots',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
        // A controlling service worker would serve a cached copy past the build
        serviceWorkers: 'block',
        // No chart or page animations in an image
        contextOptions: { reducedMotion: 'reduce' },
      },
    },
  ],
  webServer: {
    // Never reused: a stale preview would photograph an old build
    command: `npx vite build --base=${SHOTS_BASE} --outDir dist-shots && node scripts/write-demo-csv.mjs dist-shots && npx vite preview --outDir dist-shots --base=${SHOTS_BASE} --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}${SHOTS_BASE}`,
    reuseExistingServer: false,
    timeout: 180_000,
  },
})
