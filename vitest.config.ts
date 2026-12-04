import { defineConfig, mergeConfig } from 'vitest/config'
import { fileURLToPath } from 'node:url'
import viteConfig from './vite.config'

// Reuses vite.config.ts (plugins etc.) so tests and build can't drift apart.
// Default env is node — DOM tests opt in with a `// @vitest-environment jsdom` docblock.
export default mergeConfig(
  viteConfig,
  defineConfig({
    resolve: {
      // vite-plugin-pwa's virtual module id isn't loadable by Vitest's module runner
      alias: {
        'virtual:pwa-register/react': fileURLToPath(
          new URL('./src/components/pwaRegister.fixture.ts', import.meta.url)
        ),
      },
    },
    test: {
      environment: 'node',
      globals: true,
      // Unit tests only — e2e/*.spec.ts belongs to Playwright (`npm run e2e`)
      include: ['src/**/*.test.{ts,tsx}'],
      // A file's first antd render (CSS-in-JS styles, cold module graph) can take > 5s under a full
      // parallel run (App.test's Dashboard, CsvWarningBanner); alone they take well under a second
      testTimeout: 15_000,
      // `npm run test:coverage` (CI). Floors per directory (`thresholds`) are a floor — never lower
      // one to make CI pass; raise them when coverage grows
      coverage: {
        provider: 'v8',
        include: ['src/**/*.{ts,tsx}'],
        exclude: ['src/**/*.test.{ts,tsx}', 'src/**/*.fixture.{ts,tsx}', 'src/**/*.bench.ts'],
        reporter: ['text-summary', 'html'],
        // Floors = measured baseline − 2, rounded down (baseline in Claude_History → Tests)
        thresholds: {
          'src/utils/**': { statements: 96, branches: 93, functions: 96, lines: 97 },
          'src/hooks/**': { statements: 80, branches: 70, functions: 84, lines: 82 },
        },
      },
    },
  })
)
