import { chromium, type FullConfig } from '@playwright/test'
import { TEST_CSV, serveFixtures } from './fixtures'

// Dev-server warm-up (main config only): every page visited once before the workers start, so the
// first tests don't pay Vite's cold compile. Never fails the run. Paths mirror src/routes/pages.ts
// PAGES (not imported: it pulls in the React app); `/` first — it compiles the shared graph.
const WARM_PATHS = ['/', '/shows', '/shows/1', '/stats']

export default async function globalSetup(config: FullConfig) {
  const baseURL = config.projects[0]?.use.baseURL
  if (!baseURL) return
  const browser = await chromium.launch()
  try {
    const context = await browser.newContext({ baseURL })
    const visit = async (path: string) => {
      const page = await context.newPage()
      await serveFixtures(page, TEST_CSV)
      await page
        .goto(path, { waitUntil: 'networkidle', timeout: 60_000 })
        .catch((e: unknown) => console.warn(`e2e warm-up: ${path} — ${String(e)}`))
    }
    const [first = '/', ...rest] = WARM_PATHS
    await visit(first)
    await Promise.all(rest.map(visit))
  } finally {
    await browser.close()
  }
}
