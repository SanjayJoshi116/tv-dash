import { defineConfig, devices, type ReporterDescription } from '@playwright/test'

// Browser e2e suite (`npm run e2e`). Tests serve their own CSV via route interception
// (e2e/fixtures.ts) — only the "real CSV" smoke test reads public/tv_series.csv, and skips
// itself when that file is absent (it's gitignored, so CI has none).
// e2e/pwa.spec.ts has its own config (playwright.pwa.config.ts, `npm run e2e:pwa`): it needs a
// production build, and Playwright starts every webServer of a config on every run.
const PORT = 5199

// CI reporters for one suite (`e2e`, `pwa`, `subpath`): its own html folder and json file, so the
// three suites run one after another in a CI job don't overwrite each other's report; the json
// files feed scripts/flaky-summary.mjs (tests that passed only on the retry → job summary). Not
// under one html folder — the html reporter empties its folder. Locally: list only.
export const suiteReporter = (suite: string): ReporterDescription[] | 'list' =>
  process.env.CI
    ? [
        ['list'],
        ['html', { open: 'never', outputFolder: `playwright-report/${suite}` }],
        ['json', { outputFile: `reports/${suite}.json` }],
      ]
    : 'list'

// What the other configs (pwa, subpath, screenshots) build on: everything but the dev-server warm-up
export const shared = defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // A fresh dev server compiles each route on first request; with parallel workers the first
  // Dashboard / Stats loads can take longer than the 5s default
  expect: { timeout: 15_000 },
  reporter: suiteReporter('e2e'),
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      testIgnore: ['pwa.spec.ts', 'subpath.spec.ts'],
      use: { ...devices['Desktop Chrome'], viewport: { width: 1400, height: 900 } },
    },
  ],
  webServer: {
    command: `npm run dev -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
})

// Compiles every page on the dev server before the first test (runs once webServer is up)
export default defineConfig({ ...shared, globalSetup: './e2e/global-setup.ts' })
