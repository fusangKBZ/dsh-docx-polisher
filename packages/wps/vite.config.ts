import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const require = createRequire(import.meta.url)
const jszipBrowserEntry = require.resolve('jszip/dist/jszip.min.js')

export default defineConfig({
  base: './',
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
