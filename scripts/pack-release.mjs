import { execSync } from 'node:child_process'
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const __dirname = dirname(fileURLToPath(import.meta.url))
const rootDir = resolve(__dirname, '..')
const releaseDir = resolve(rootDir, 'release')
const dshDir = resolve(rootDir, 'packages/dsh')
const wpsDir = resolve(rootDir, 'packages/wps')
const wpsDistDir = resolve(wpsDir, 'dist')

const require = createRequire(resolve(rootDir, 'packages/core/package.json'))
const JSZip = require('jszip')

mkdirSync(releaseDir, { recursive: true })

// 1. Pack DSH plugin tarball (.tgz)
console.log('[pack] Packing DSH plugin (.tgz)...')
execSync(`npm pack --pack-destination "${releaseDir}"`, {
  cwd: dshDir,
  stdio: 'inherit',
})

// 2. Pack WPS portable static distribution (.zip)
const wpsPkg = JSON.parse(readFileSync(resolve(wpsDir, 'package.json'), 'utf8'))
const wpsVersion = wpsPkg.version || '0.4.2'
const wpsZipPath = resolve(releaseDir, `docx-polisher-wps-${wpsVersion}.zip`)

const zip = new JSZip()
function addDirToZip(dir, baseDir) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    const st = statSync(full)
    if (st.isDirectory()) {
      addDirToZip(full, baseDir)
    } else {
      const rel = relative(baseDir, full).replace(/\\/g, '/')
      zip.file(rel, readFileSync(full))
    }
  }
}

addDirToZip(wpsDistDir, wpsDistDir)
zip.file('README.md', readFileSync(resolve(wpsDir, 'README.md')))

const winOneClickBat = [
  '@echo off',
  'chcp 65001 >nul',
  `echo ============================================================`,
  `echo   Docx Polisher WPS Add-in v${wpsVersion} Offline Installer`,
  `echo ============================================================`,
  'echo.',
  `powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0install-scripts\\install-wps-windows.ps1" -SourceDir "%~dp0." -Version "${wpsVersion}"`,
  'if %errorlevel% neq 0 (',
  '  echo.',
  '  echo [ERROR] Installation failed. Please check the output above.',
  '  pause',
  '  exit /b %errorlevel%',
  ')',
  'echo.',
  'pause',
  '',
].join('\r\n')
zip.file('一键安装或升级-Windows.bat', winOneClickBat)

const zipBuffer = await zip.generateAsync({
  type: 'nodebuffer',
  compression: 'DEFLATE',
  compressionOptions: { level: 9 },
})
writeFileSync(wpsZipPath, zipBuffer)

console.log(`[pack] Created WPS distribution zip: ${wpsZipPath} (${(zipBuffer.byteLength / 1024).toFixed(1)} KB)`)
