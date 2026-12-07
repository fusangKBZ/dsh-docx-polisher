import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const require = createRequire(import.meta.url)
const jszipBrowserEntry = require.resolve('jszip/dist/jszip.min.js')
const wpsPkg = JSON.parse(readFileSync(resolve(__dirname, 'package.json'), 'utf8')) as { version?: string }
const appVersion = wpsPkg.version || '0.4.2'

export default defineConfig({
  base: './',
  define: {
    __WPS_ADDIN_VERSION__: JSON.stringify(appVersion),
  },
  plugins: [react()],
  resolve: {
    alias: {
      jszip: jszipBrowserEntry,
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'chrome87',
    assetsInlineLimit: 8192,
    rollupOptions: {
      input: {
        index: resolve(__dirname, 'index.html'),
        taskpane: resolve(__dirname, 'taskpane.html'),
      },
    },
  },
})
