// `npm run analyze`: production build with the bundle treemap (rollup-plugin-visualizer, enabled
// by ANALYZE=1 in vite.config.ts) → reports/bundle-stats.html. Set here so the script works in any shell.
import { build } from 'vite'

process.env.ANALYZE = '1'
await build()
console.log('Bundle treemap written to reports/bundle-stats.html')
