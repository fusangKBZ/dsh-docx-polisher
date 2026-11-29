import { defineConfig } from 'tsdown'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const jszipBrowserEntry = require.resolve('jszip/dist/jszip.min.js')

export default defineConfig([
  // 1. Host (Node.js ESM) bundle — inlines @docx-polisher/core so packed .tgz has zero workspace deps
  {
    entry: { index: 'src/index.ts' },
    outDir: 'lib',
    format: ['esm'],
    platform: 'node',
    target: 'node20',
    clean: false,
    dts: false,
    noExternal: ['@docx-polisher/core'],
    external: [
      /^@deepseek-ai\//,
      'dsh-better-sidebar',
      'jszip',
      '@xmldom/xmldom',
      'diff',
    ],
  },
  // 2. Client (Browser ModuleLoader) bundle
  {
    entry: { client: 'src/client/index.tsx' },
    outDir: 'lib',
    format: ['cjs'],
    platform: 'browser',
    target: 'es2022',
    clean: false,
    dts: false,
    noExternal: ['@docx-polisher/core', 'docx-preview', 'jszip', 'diff'],
    external: [
      'react',
      'react-dom',
      'react/jsx-runtime',
      'react/jsx-dev-runtime',
      /^@deepseek-ai\//,
      'dsh-better-sidebar',
    ],
    alias: {
      jszip: jszipBrowserEntry,
    },
    outputOptions: {
      entryFileNames: 'client.js',
      banner: 'window.__ModuleLoader__.load({\n\tid: "docx-polisher",\n\tfactory: (require) => {\n\t\tvar module = { exports: {} };\n\t\tvar exports = module.exports;\n',
      footer: '\n\t\treturn module.exports;\n\t}\n});\n',
    },
  },
])
