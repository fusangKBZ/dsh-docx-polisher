import { readFileSync, writeFileSync, copyFileSync, existsSync, mkdirSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const pkgDir = resolve(__dirname, '..')
const distDir = resolve(pkgDir, 'dist')
const pkg = JSON.parse(readFileSync(resolve(pkgDir, 'package.json'), 'utf8'))

const addinName = 'docx-polisher'
const version = pkg.version || '0.4.2'
const folderName = `${addinName}_${version}`

// 1. Offline local publish.xml template (used by install scripts in %APPDATA%/kingsoft/wps/jsaddons or ~/.local/share/Kingsoft/wps/jsaddons)
const offlinePublishXml = `<?xml version="1.0" encoding="UTF-8"?>
<jsplugins>
  <jsplugin type="wps" name="${addinName}" url="./${folderName}/" version="${version}" enable="enable_dev" install="null" />
</jsplugins>
`

// 2. Intranet / Government HTTP static server publish.xml template (replace http://192.168.1.10:8080 with your server)
const intranetPublishXml = `<?xml version="1.0" encoding="UTF-8"?>
<jsplugins>
  <!-- 将下方 url 替换为内网静态文件服务器部署本 dist 目录的实际地址 -->
  <jspluginonline type="wps" name="${addinName}" url="http://127.0.0.1:3889/docx-polisher/" version="${version}" />
</jsplugins>
`

mkdirSync(distDir, { recursive: true })
writeFileSync(resolve(distDir, 'publish.xml'), offlinePublishXml, 'utf8')
writeFileSync(resolve(distDir, 'publish-intranet.xml'), intranetPublishXml, 'utf8')

// Copy cross-platform install/uninstall scripts alongside dist for portable distribution
const scriptFiles = [
  'install-wps-windows.ps1',
  'uninstall-wps-windows.ps1',
  'install-wps-linux.sh',
  'uninstall-wps-linux.sh',
]
const outScriptsDir = resolve(distDir, 'install-scripts')
mkdirSync(outScriptsDir, { recursive: true })
for (const fname of scriptFiles) {
  const src = resolve(__dirname, fname)
  if (existsSync(src)) {
    copyFileSync(src, resolve(outScriptsDir, fname))
  }
}

console.log(`[wps] Generated publish.xml & publish-intranet.xml in ${distDir} (${folderName})`)
