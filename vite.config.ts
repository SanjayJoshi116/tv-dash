import path from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { SYSTEM_THEME, THEMES, resolveThemeName } from './src/themes'
import { BOOT_THEME_COLOR, themeBootScript } from './src/themeBootScript'
import { CSV_FILE } from './src/constants/csvFile'

// Inline <head> script (src/themeBootScript.ts) + the theme-color meta it updates, emitted right
// before it (System-dark headerBg as the no-JS value — no theme color is hand-typed in
// index.html). AppThemeProvider (src/ThemeContext.tsx) sets the same values once React mounts.
function themeBoot(): Plugin {
  const code = themeBootScript()
  return {
    name: 'tvdash-theme-boot',
    transformIndexHtml: () => [
      { tag: 'meta', attrs: { name: 'theme-color', content: BOOT_THEME_COLOR }, injectTo: 'head' },
      { tag: 'script', children: code, injectTo: 'head' },
    ],
  }
}

// Dev only: saving public/tv_series.csv (series-search.py, an editor) tells the open app to refresh
// its data in the background (TvDataProvider listens for `tvdash:csv`) — no full page reload, URL
// kept. Debounced client-side; nothing of this reaches a production build (`apply: 'serve'`, and
// the client code sits behind `import.meta.hot`).
function csvWatch(): Plugin {
  let csvPath = ''
  return {
    name: 'tvdash-csv-watch',
    apply: 'serve',
    configResolved(config) {
      csvPath = path.resolve(config.publicDir, CSV_FILE)
    },
    configureServer(server) {
      server.watcher.add(csvPath)
      // `add` too: series-search.py writes a temp file + os.replace, which can look like a new file
      const notify = (file: string) => {
        if (path.resolve(file) === csvPath) server.ws.send({ type: 'custom', event: 'tvdash:csv' })
      }
      server.watcher.on('change', notify)
      server.watcher.on('add', notify)
    },
    // Vite would otherwise do its own full reload for a changed public file
    handleHotUpdate({ file }) {
      if (path.resolve(file) === csvPath) return []
    },
  }
}

// Installable + offline production build (service worker is build-only; dev is unchanged).
// Precaches the app shell. The CSV is data (and gitignored) and is NOT cached by the service
// worker: the app keeps its own saved copy in IndexedDB (utils/csvCache.ts), which knows it
// wasn't confirmed by the server — a SW cache answer would look like a fresh 200. Posters (TMDB)
// are not cached. `prompt`: a new
// version waits for the user's Reload (UpdatePrompt) instead of swapping code mid-session.
const pwaTheme = THEMES[resolveThemeName(SYSTEM_THEME, true)]
const pwa = VitePWA({
  registerType: 'prompt',
  injectRegister: false,
  // Manifest icons are install-time only — not precached (see globIgnores)
  includeManifestIcons: false,
  manifest: {
    name: 'TV Dashboard',
    short_name: 'TV Dash',
    description: 'Personal TV watch-history dashboard',
    // start_url / scope: left to the plugin, which uses Vite's base (sub-path deploys)
    display: 'standalone',
    theme_color: pwaTheme.headerBg,
    background_color: pwaTheme.contentBg,
    icons: [
      // Relative: resolved against the manifest's URL, i.e. under the base
      { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
      { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
      { src: 'pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  },
  workbox: {
    // manifest.webmanifest is added by the plugin itself; the pwa-*.png icons are only fetched
    // by the browser at install time, so they stay out of the precache
    globPatterns: ['**/*.{js,css,html,svg,png,ico}'],
    globIgnores: ['pwa-*.png'],
    // Deep links (/shows/12) open offline; a URL with a file extension (/tv_series.csv opened in
    // a tab) is a file, not an app route — let it through to the network
    // Relative (the plugin's default, resolved under the SW's base) — never '/index.html'
    navigateFallback: 'index.html',
    navigateFallbackDenylist: [/\.[a-z0-9]+$/i],
  },
})

// `npm run analyze` (ANALYZE=1): treemap of every chunk with gzip sizes → reports/bundle-stats.html.
// Opt-in so a normal build writes nothing extra. Never at the repo root: the dev server would answer
// `/stats` (the Statistics route) with a root `stats.html`.
// Imported only then (Vite awaits a plugin promise), so dev / build / Vitest don't load it.
const analyze =
  process.env.ANALYZE === '1' &&
  import('rollup-plugin-visualizer').then(({ visualizer }) =>
    visualizer({ filename: 'reports/bundle-stats.html', gzipSize: true, template: 'treemap' })
  )

export default defineConfig({
  plugins: [react(), themeBoot(), csvWatch(), pwa, analyze],
  // Browser floor = first versions with ES2023 array methods (toSorted / toReversed / findLast),
  // which the app calls at runtime. esbuild transpiles syntax only and adds no polyfills.
  build: {
    target: ['es2022', 'chrome110', 'edge110', 'firefox115', 'safari16'],
    // No vendor chunk groups: every split measured grew first-load JS (Claude_History → Tests,
    // bundle budget). Chunk budgets: bundle-budget.json (CI).
  },
})
