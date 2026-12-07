import JSZip from 'jszip'
import type { KeyValueStore } from './settings-store.ts'
import type { WpsFileSystem, WpsGlobalHost } from './wps-bridge.ts'

export const DEFAULT_GITHUB_REPO = 'fusangKBZ/dsh-docx-polisher'
export const ADDIN_NAME = 'docx-polisher'
const UPDATE_CACHE_KEY = 'docx_polisher_wps_update_cache_v1'
export const UPDATE_CACHE_TTL_MS = 12 * 60 * 60 * 1000

const TEXT_FILE_EXT_RE = /\.(html?|js|mjs|cjs|css|xml|svg|json|md|txt|map|ps1|sh)$/i
const REQUIRED_ADDIN_FILES = ['ribbon.xml', 'index.html', 'taskpane.html']
const SKIPPED_ZIP_PREFIXES = ['install-scripts/', 'publish.xml', 'publish-intranet.xml']

export interface ReleaseAssetInfo {
  name: string
  downloadUrl: string
  size: number
  sha256?: string
}

export interface UpdateCheckResult {
  repo: string
  currentVersion: string
  latestVersion: string
  tagName: string
  releaseName: string
  publishedAt: string
  releaseNotes: string
  htmlUrl: string
  hasUpdate: boolean
  asset?: ReleaseAssetInfo
  checkedAt: string
  fromCache?: boolean
}

export type UpdateProgressStage =
  | 'downloading'
  | 'verifying'
  | 'extracting'
  | 'writing'
  | 'updating-manifest'
  | 'done'

export interface InAppUpdateResult {
  installedVersion: string
  targetDir: string
  publishXmlPath: string
  filesWritten: number
}

export class UpdaterFallbackError extends Error {
  readonly reasonCode: 'no-filesystem' | 'no-addons-root' | 'download-failed' | 'no-asset'

  constructor(
    reasonCode: 'no-filesystem' | 'no-addons-root' | 'download-failed' | 'no-asset',
    message: string,
  ) {
    super(message)
    this.name = 'UpdaterFallbackError'
    this.reasonCode = reasonCode
  }
}

export function getCurrentAddinVersion(): string {
  try {
    if (typeof __WPS_ADDIN_VERSION__ === 'string' && __WPS_ADDIN_VERSION__.trim()) {
      return __WPS_ADDIN_VERSION__.trim()
    }
  } catch {
    // Fallback in non-Vite test environments
  }
  return '0.4.2'
}

export function normalizeVersion(raw: string): string {
  return raw.trim().replace(/^[vV]/, '')
}

function parseSemver(raw: string): { nums: number[]; pre: string } {
  const cleaned = normalizeVersion(raw)
  const [corePart = '', prePart = ''] = cleaned.split('-', 2)
  const nums = corePart.split('.').map(part => {
    const n = Number.parseInt(part, 10)
    return Number.isFinite(n) ? n : 0
  })
  while (nums.length < 3) nums.push(0)
  return { nums, pre: prePart }
}

/**
 * Compare two semver strings. Returns > 0 if a > b, < 0 if a < b, 0 if equal.
 */
export function compareSemver(a: string, b: string): number {
  const pa = parseSemver(a)
  const pb = parseSemver(b)
  const len = Math.max(pa.nums.length, pb.nums.length)
  for (let i = 0; i < len; i++) {
    const diff = (pa.nums[i] ?? 0) - (pb.nums[i] ?? 0)
    if (diff !== 0) return diff
  }
  if (!pa.pre && !pb.pre) return 0
  if (!pa.pre && pb.pre) return 1
  if (pa.pre && !pb.pre) return -1
  return pa.pre.localeCompare(pb.pre)
}

export function buildMirroredUrl(rawUrl: string, mirrorPrefix?: string): string {
  const prefix = (mirrorPrefix ?? '').trim()
  if (!prefix) return rawUrl
  return `${prefix.replace(/\/+$/, '')}/${rawUrl}`
}

function defaultStorage(): KeyValueStore | null {
  try {
    if (typeof globalThis.localStorage !== 'undefined') {
      return globalThis.localStorage
    }
  } catch {
    // ignore restricted storage
  }
  return null
}

export function loadCachedUpdateResult(
  repo: string,
  currentVersion: string,
  storage: KeyValueStore | null = defaultStorage(),
  nowMs: number = Date.now(),
): UpdateCheckResult | null {
  if (!storage) return null
  try {
    const raw = storage.getItem(UPDATE_CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as UpdateCheckResult
    if (!parsed || parsed.repo !== repo || !parsed.checkedAt) return null
    const age = nowMs - new Date(parsed.checkedAt).getTime()
    if (!Number.isFinite(age) || age < 0 || age > UPDATE_CACHE_TTL_MS) return null
    const hasUpdate = compareSemver(parsed.latestVersion, currentVersion) > 0
    return {
      ...parsed,
      currentVersion,
      hasUpdate,
      fromCache: true,
    }
  } catch {
    return null
  }
}

interface GithubReleaseAssetPayload {
  name?: string
  browser_download_url?: string
  size?: number
  digest?: string
}

interface GithubReleasePayload {
  tag_name?: string
  name?: string
  published_at?: string
  body?: string
  html_url?: string
  assets?: GithubReleaseAssetPayload[]
}

export async function checkGithubLatestRelease(options?: {
  repo?: string
  currentVersion?: string
  force?: boolean
  storage?: KeyValueStore | null
  fetchImpl?: typeof fetch
  timeoutMs?: number
}): Promise<UpdateCheckResult> {
  const repo = (options?.repo || DEFAULT_GITHUB_REPO).trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\/+$/, '')
  if (!/^[^/\s]+\/[^/\s]+$/.test(repo)) {
    throw new Error('GitHub 仓库格式不正确，应为 owner/repo（例如 fusangKBZ/dsh-docx-polisher）')
  }
  const currentVersion = normalizeVersion(options?.currentVersion || getCurrentAddinVersion())
  const storage = options?.storage === undefined ? defaultStorage() : options.storage

  if (!options?.force) {
    const cached = loadCachedUpdateResult(repo, currentVersion, storage)
    if (cached) return cached
  }

  const fetchFn = options?.fetchImpl ?? globalThis.fetch
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), options?.timeoutMs ?? 15_000)

  try {
    const apiUrl = `https://api.github.com/repos/${repo}/releases/latest`
    const resp = await fetchFn(apiUrl, {
      method: 'GET',
      headers: {
        Accept: 'application/vnd.github+json',
      },
      signal: controller.signal,
    })

    if (resp.status === 404) {
      throw new Error(
        '未找到 GitHub Release（404）。若仓库当前仍为 Private 私有状态，请先在 GitHub 设为 Public 并确认已发布 Release 后再检查。',
      )
    }
    if (resp.status === 403) {
      throw new Error('GitHub API 请求频率受限（403），请稍后重试或直接打开 Release 页面查看。')
    }
    if (!resp.ok) {
      throw new Error(`检查更新失败（HTTP ${resp.status}）`)
    }

    const data = (await resp.json()) as GithubReleasePayload
    const tagName = (data.tag_name ?? '').trim()
    if (!tagName) {
      throw new Error('GitHub Release 响应缺少版本号标签（tag_name）')
    }

    const latestVersion = normalizeVersion(tagName)
    const assets = Array.isArray(data.assets) ? data.assets : []
    const matchedAsset =
      assets.find(a => typeof a.name === 'string' && /^docx-polisher-wps-.*\.zip$/i.test(a.name)) ??
      assets.find(a => typeof a.name === 'string' && /\.zip$/i.test(a.name))

    let asset: ReleaseAssetInfo | undefined
    if (matchedAsset?.name && matchedAsset.browser_download_url) {
      const shaMatch = typeof matchedAsset.digest === 'string'
        ? /^sha256:([a-f0-9]{64})$/i.exec(matchedAsset.digest.trim())
        : null
      asset = {
        name: matchedAsset.name,
        downloadUrl: matchedAsset.browser_download_url,
        size: typeof matchedAsset.size === 'number' ? matchedAsset.size : 0,
        sha256: shaMatch?.[1]?.toLowerCase(),
      }
    }

    const result: UpdateCheckResult = {
      repo,
      currentVersion,
      latestVersion,
      tagName,
      releaseName: (data.name ?? tagName).trim(),
      publishedAt: data.published_at ?? '',
      releaseNotes: (data.body ?? '').trim(),
      htmlUrl: data.html_url || `https://github.com/${repo}/releases/tag/${tagName}`,
      hasUpdate: compareSemver(latestVersion, currentVersion) > 0,
      asset,
      checkedAt: new Date().toISOString(),
      fromCache: false,
    }

    try {
      storage?.setItem(UPDATE_CACHE_KEY, JSON.stringify(result))
    } catch {
      // ignore storage quota errors
    }

    return result
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('连接 GitHub 超时，请检查网络状况后重试')
    }
    if (err instanceof TypeError) {
      throw new Error('无法连接 GitHub（网络不可达或受代理限制），请检查网络后重试')
    }
    throw err
  } finally {
    clearTimeout(timeout)
  }
}

export function detectWpsJsAddonsRoot(
  locationHref?: string,
  wpsHost?: WpsGlobalHost,
): string | null {
  const href = locationHref ?? (typeof window !== 'undefined' ? window.location.href : '')
  if (href && /^file:\/\//i.test(href)) {
    try {
      const url = new URL(href)
      let fsPath = decodeURIComponent(url.pathname)
      // On Windows file:///C:/Users/... has a leading slash before drive letter
      if (/^\/[A-Za-z]:\//.test(fsPath)) {
        fsPath = fsPath.slice(1)
      }
      fsPath = fsPath.replace(/\\/g, '/')
      // Strip filename (e.g. taskpane.html)
      const dir = fsPath.replace(/\/[^/]*$/, '')
      const addinFolderMatch = /^(.*)\/docx-polisher_[^/]+$/i.exec(dir)
      if (addinFolderMatch?.[1]) {
        return addinFolderMatch[1].replace(/\/+$/, '')
      }
      const jsaddonsMatch = /^(.*\/jsaddons)(?:\/.*)?$/i.exec(dir)
      if (jsaddonsMatch?.[1]) {
        return jsaddonsMatch[1].replace(/\/+$/, '')
      }
    } catch {
      // fall through to Env check
    }
  }

  try {
    const appData = wpsHost?.Env?.GetAppDataPath?.()
    if (appData && appData.trim()) {
      const norm = appData.trim().replace(/\\/g, '/').replace(/\/+$/, '')
      return `${norm}/kingsoft/wps/jsaddons`
    }
  } catch {
    // ignore
  }

  return null
}

function escapeXmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

export function buildUpdatedPublishXml(
  existingXml: string | null | undefined,
  opts: { addinName?: string; version: string; targetDir: string },
): string {
  const addinName = opts.addinName || ADDIN_NAME
  const cleanDir = opts.targetDir.replace(/\\/g, '/').replace(/\/+$/, '')
  const fileUrl = cleanDir.startsWith('/') ? `file://${cleanDir}/` : `file:///${cleanDir}/`
  const newNode = `  <jsplugin type="wps" name="${escapeXmlAttr(addinName)}" url="${escapeXmlAttr(fileUrl)}" version="${escapeXmlAttr(opts.version)}" enable="enable_dev" install="null" />`

  const raw = (existingXml ?? '').trim()
  if (raw && /<jsplugins[\s>]/i.test(raw) && /<\/jsplugins>/i.test(raw)) {
    const escapedName = addinName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const existingSelfClosingRe = new RegExp(
      `[ \\t]*<jsplugin\\b[^>]*\\bname=["']${escapedName}["'][^>]*/>\\r?\\n?`,
      'gi',
    )
    const existingPairedRe = new RegExp(
      `[ \\t]*<jsplugin\\b[^>]*\\bname=["']${escapedName}["'][^>]*>[\\s\\S]*?</jsplugin>\\r?\\n?`,
      'gi',
    )
    const stripped = raw.replace(existingSelfClosingRe, '').replace(existingPairedRe, '')
    return stripped.replace(/<\/jsplugins>/i, `${newNode}\n</jsplugins>`)
  }

  return `<?xml version="1.0" encoding="UTF-8"?>\n<jsplugins>\n${newNode}\n</jsplugins>\n`
}

function fsExists(fs: WpsFileSystem, path: string): boolean {
  if (typeof fs.existsSync === 'function') return Boolean(fs.existsSync(path))
  if (typeof fs.Exists === 'function') return Boolean(fs.Exists(path))
  return false
}

function fsMkdir(fs: WpsFileSystem, path: string): void {
  if (fsExists(fs, path)) return
  if (typeof fs.mkdirSync === 'function') {
    fs.mkdirSync(path)
    return
  }
  if (typeof fs.Mkdir === 'function') {
    fs.Mkdir(path)
    return
  }
  throw new Error('WPS FileSystem 缺少目录创建接口')
}

function ensureDirRecursive(fs: WpsFileSystem, dirPath: string): void {
  const norm = dirPath.replace(/\\/g, '/').replace(/\/+$/, '')
  if (!norm || fsExists(fs, norm)) return
  const parts = norm.split('/')
  let current = ''
  for (let i = 0; i < parts.length; i++) {
    const seg = parts[i]!
    if (i === 0 && seg === '') {
      current = ''
      continue
    }
    current = i === 0 ? seg : `${current}/${seg}`
    // Skip Windows drive root like "C:"
    if (/^[A-Za-z]:$/.test(current)) continue
    if (!fsExists(fs, current)) {
      fsMkdir(fs, current)
    }
  }
}

function fsReadString(fs: WpsFileSystem, path: string): string | null {
  if (!fsExists(fs, path)) return null
  if (typeof fs.readFileString === 'function') return fs.readFileString(path)
  if (typeof fs.ReadFile === 'function') return fs.ReadFile(path)
  return null
}

function fsWriteString(fs: WpsFileSystem, path: string, content: string): void {
  if (typeof fs.writeFileString === 'function') {
    fs.writeFileString(path, content)
    return
  }
  if (typeof fs.WriteFile === 'function') {
    fs.WriteFile(path, content)
    return
  }
  throw new Error('WPS FileSystem 缺少文本写入接口')
}

function uint8ToBinaryString(bytes: Uint8Array): string {
  const chunks: string[] = []
  const chunkSize = 0x8000
  for (let i = 0; i < bytes.length; i += chunkSize) {
    chunks.push(String.fromCharCode(...bytes.subarray(i, i + chunkSize)))
  }
  return chunks.join('')
}

function fsWriteBinary(fs: WpsFileSystem, path: string, bytes: Uint8Array): void {
  const binary = uint8ToBinaryString(bytes)
  if (typeof fs.writeAsBinaryString === 'function') {
    fs.writeAsBinaryString(path, binary)
    return
  }
  if (typeof fs.WriteBinaryFile === 'function') {
    fs.WriteBinaryFile(path, binary)
    return
  }
  // Fallback for builds exposing only writeFileString
  fsWriteString(fs, path, binary)
}

export function sanitizeZipEntryPath(name: string): string | null {
  const norm = name.replace(/\\/g, '/').replace(/^\.\//, '')
  if (!norm || norm.startsWith('/') || /^[A-Za-z]:/.test(norm)) return null
  const segments = norm.split('/')
  if (segments.some(s => s === '..' || s === '')) return null
  return norm
}

async function computeSha256Hex(buffer: ArrayBuffer): Promise<string | null> {
  try {
    if (!globalThis.crypto?.subtle) return null
    const digest = await globalThis.crypto.subtle.digest('SHA-256', buffer)
    return Array.from(new Uint8Array(digest))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('')
  } catch {
    return null
  }
}

export async function performInAppWpsUpdate(options: {
  update: UpdateCheckResult
  mirrorPrefix?: string
  wpsHost?: WpsGlobalHost
  locationHref?: string
  fetchImpl?: typeof fetch
  onProgress?: (stage: UpdateProgressStage, detail: string) => void
}): Promise<InAppUpdateResult> {
  const { update, onProgress } = options
  if (!update.asset?.downloadUrl) {
    throw new UpdaterFallbackError('no-asset', '该 Release 未包含 WPS 离线安装包（docx-polisher-wps-*.zip）')
  }

  const host = options.wpsHost ?? (typeof window !== 'undefined' ? window.wps : undefined)
  const fs = host?.FileSystem
  if (!fs || (!fs.writeFileString && !fs.WriteFile)) {
    throw new UpdaterFallbackError(
      'no-filesystem',
      '当前运行环境未开放 wps.FileSystem 写入能力，请使用下方一键升级命令完成更新',
    )
  }

  const addonsRoot = detectWpsJsAddonsRoot(options.locationHref, host)
  if (!addonsRoot) {
    throw new UpdaterFallbackError(
      'no-addons-root',
      '未能自动定位本机 WPS jsaddons 目录（如处于在线网页预览模式），请使用下方一键升级命令',
    )
  }

  const downloadUrl = buildMirroredUrl(update.asset.downloadUrl, options.mirrorPrefix)
  onProgress?.('downloading', `正在下载 ${update.asset.name}...`)

  const fetchFn = options.fetchImpl ?? globalThis.fetch
  let buffer: ArrayBuffer
  try {
    const resp = await fetchFn(downloadUrl, { method: 'GET' })
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status}`)
    }
    buffer = await resp.arrayBuffer()
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err)
    throw new UpdaterFallbackError(
      'download-failed',
      `应用内下载安装包失败（${detail}，可能受网络或跨域限制），可配置下载镜像前缀或使用下方一键升级命令`,
    )
  }

  if (update.asset.sha256) {
    onProgress?.('verifying', '正在校验安装包 SHA-256 完整性...')
    const actualHash = await computeSha256Hex(buffer)
    if (actualHash && actualHash !== update.asset.sha256) {
      throw new Error(`安装包 SHA-256 校验失败（预期 ${update.asset.sha256.slice(0, 12)}，实际 ${actualHash.slice(0, 12)}），已中止安装`)
    }
  }

  onProgress?.('extracting', '正在解压并验证安装包结构...')
  const zip = await JSZip.loadAsync(buffer)
  const validEntries: Array<{ relPath: string; entry: JSZip.JSZipObject }> = []
  const fileSet = new Set<string>()

  for (const [rawName, entry] of Object.entries(zip.files)) {
    if (entry.dir) continue
    const relPath = sanitizeZipEntryPath(rawName)
    if (!relPath) {
      throw new Error(`安装包包含非法路径「${rawName}」，已中止写入`)
    }
    fileSet.add(relPath)
    if (SKIPPED_ZIP_PREFIXES.some(prefix => relPath === prefix || relPath.startsWith(prefix))) {
      continue
    }
    validEntries.push({ relPath, entry })
  }

  for (const reqFile of REQUIRED_ADDIN_FILES) {
    if (!fileSet.has(reqFile)) {
      throw new Error(`安装包缺少核心文件 ${reqFile}，已中止安装以保护现有版本`)
    }
  }

  const targetDir = `${addonsRoot}/${ADDIN_NAME}_${update.latestVersion}`
  onProgress?.('writing', `正在写入 ${validEntries.length} 个文件至 ${ADDIN_NAME}_${update.latestVersion}...`)
  ensureDirRecursive(fs, targetDir)

  let filesWritten = 0
  for (const { relPath, entry } of validEntries) {
    const outPath = `${targetDir}/${relPath}`
    const parentDir = outPath.replace(/\/[^/]+$/, '')
    ensureDirRecursive(fs, parentDir)
    if (TEXT_FILE_EXT_RE.test(relPath)) {
      const content = await entry.async('string')
      fsWriteString(fs, outPath, content)
    } else {
      const bytes = await entry.async('uint8array')
      fsWriteBinary(fs, outPath, bytes)
    }
    filesWritten++
  }

  onProgress?.('updating-manifest', '正在备份并更新 publish.xml...')
  const publishXmlPath = `${addonsRoot}/publish.xml`
  const existingPublish = fsReadString(fs, publishXmlPath)
  if (existingPublish) {
    const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)
    try {
      fsWriteString(fs, `${publishXmlPath}.bak-${stamp}`, existingPublish)
    } catch {
      // backup failure should not block writing publish.xml
    }
  }
  const nextPublishXml = buildUpdatedPublishXml(existingPublish, {
    addinName: ADDIN_NAME,
    version: update.latestVersion,
    targetDir,
  })
  fsWriteString(fs, publishXmlPath, nextPublishXml)

  onProgress?.('done', `已在线更新至 v${update.latestVersion}，完全关闭并重启 WPS 后生效`)
  return {
    installedVersion: update.latestVersion,
    targetDir,
    publishXmlPath,
    filesWritten,
  }
}

export function buildFallbackUpgradeCommands(
  update: UpdateCheckResult,
  mirrorPrefix?: string,
): {
  downloadUrl: string
  windowsPowerShell: string
  linuxBash: string
} {
  const rawUrl =
    update.asset?.downloadUrl ??
    `https://github.com/${update.repo}/releases/download/${update.tagName}/${ADDIN_NAME}-wps-${update.latestVersion}.zip`
  const downloadUrl = buildMirroredUrl(rawUrl, mirrorPrefix)

  const psSafeUrl = downloadUrl.replace(/'/g, "''")
  const windowsPowerShell = `$u='${psSafeUrl}'; $d=Join-Path $env:TEMP 'docx-polisher-upd'; Remove-Item $d -Recurse -Force -EA 0; New-Item -ItemType Directory $d|Out-Null; Invoke-WebRequest $u -OutFile "$d\\pkg.zip"; Expand-Archive "$d\\pkg.zip" "$d\\ext" -Force; powershell -ExecutionPolicy Bypass -File "$d\\ext\\install-scripts\\install-wps-windows.ps1" -SourceDir "$d\\ext" -Version '${update.latestVersion}'`

  const shSafeUrl = downloadUrl.replace(/'/g, "'\\''")
  const linuxBash = `U='${shSafeUrl}'; D=/tmp/docx-polisher-upd; rm -rf "$D" && mkdir -p "$D/ext" && curl -fsSL "$U" -o "$D/pkg.zip" && unzip -qo "$D/pkg.zip" -d "$D/ext" && bash "$D/ext/install-scripts/install-wps-linux.sh" "$D/ext" "${update.latestVersion}"`

  return { downloadUrl, windowsPowerShell, linuxBash }
}

export function openExternalUrl(url: string, wpsHost?: WpsGlobalHost): void {
  const host = wpsHost ?? (typeof window !== 'undefined' ? window.wps : undefined)
  try {
    if (typeof host?.OAAssist?.ShellExecute === 'function') {
      host.OAAssist.ShellExecute(url)
      return
    }
  } catch {
    // fallback to window.open
  }
  try {
    window.open(url, '_blank', 'noopener,noreferrer')
  } catch {
    // ignore
  }
}
