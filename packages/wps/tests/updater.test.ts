import JSZip from 'jszip'
import { describe, expect, it } from 'vitest'
import type { KeyValueStore } from '../src/settings-store.ts'
import {
  buildFallbackUpgradeCommands,
  buildMirroredUrl,
  buildUpdatedPublishXml,
  checkGithubLatestRelease,
  compareSemver,
  detectWpsJsAddonsRoot,
  performInAppWpsUpdate,
  sanitizeZipEntryPath,
  UpdaterFallbackError,
  type UpdateCheckResult,
} from '../src/updater.ts'
import type { WpsGlobalHost } from '../src/wps-bridge.ts'

function createMemoryStorage(): KeyValueStore {
  const map = new Map<string, string>()
  return {
    getItem: k => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v)
    },
  }
}

describe('WPS GitHub version checker & in-app online updater', () => {
  it('compares semver strings accurately and builds mirrored download URLs', () => {
    expect(compareSemver('v0.4.2', '0.4.1')).toBeGreaterThan(0)
    expect(compareSemver('0.4.1', 'v0.4.1')).toBe(0)
    expect(compareSemver('0.4.1', '0.5.0')).toBeLessThan(0)
    expect(compareSemver('1.0.0', '1.0.0-beta.1')).toBeGreaterThan(0)

    expect(buildMirroredUrl('https://github.com/a/b/releases/download/v1.0.0/pkg.zip', '')).toBe(
      'https://github.com/a/b/releases/download/v1.0.0/pkg.zip',
    )
    expect(buildMirroredUrl('https://github.com/a/b/releases/download/v1.0.0/pkg.zip', 'https://gh-proxy.com///')).toBe(
      'https://gh-proxy.com/https://github.com/a/b/releases/download/v1.0.0/pkg.zip',
    )
  })

  it('detects Windows and Linux WPS jsaddons root directories from file:// URL or Env fallback', () => {
    expect(
      detectWpsJsAddonsRoot(
        'file:///C:/Users/%E5%BC%A0%E4%B8%89/AppData/Roaming/kingsoft/wps/jsaddons/docx-polisher_0.4.1/taskpane.html#tab=settings',
      ),
    ).toBe('C:/Users/张三/AppData/Roaming/kingsoft/wps/jsaddons')

    expect(
      detectWpsJsAddonsRoot(
        'file:///home/user/.local/share/Kingsoft/wps/jsaddons/docx-polisher_0.4.1/taskpane.html',
      ),
    ).toBe('/home/user/.local/share/Kingsoft/wps/jsaddons')

    const envHost: WpsGlobalHost = {
      Env: { GetAppDataPath: () => 'C:\\Users\\demo\\AppData\\Roaming' },
    }
    expect(detectWpsJsAddonsRoot('http://localhost:5173/taskpane.html', envHost)).toBe(
      'C:/Users/demo/AppData/Roaming/kingsoft/wps/jsaddons',
    )
  })

  it('updates publish.xml for docx-polisher while preserving sibling WPS add-ins', () => {
    const existing = `<?xml version="1.0" encoding="UTF-8"?>
<jsplugins>
  <jsplugin type="wps" name="other-addin" url="file:///C:/addons/other_1.0.0/" version="1.0.0" enable="enable_dev" install="null" />
  <jsplugin type="wps" name="docx-polisher" url="file:///C:/addons/docx-polisher_0.4.1/" version="0.4.1" enable="enable_dev" install="null" />
</jsplugins>`

    const updated = buildUpdatedPublishXml(existing, {
      version: '0.4.2',
      targetDir: 'C:/addons/docx-polisher_0.4.2',
    })
    expect(updated).toContain('name="other-addin"')
    expect(updated).not.toContain('docx-polisher_0.4.1')
    expect(updated).toContain('name="docx-polisher"')
    expect(updated).toContain('url="file:///C:/addons/docx-polisher_0.4.2/"')
    expect(updated).toContain('version="0.4.2"')
  })

  it('checks GitHub latest release with 12h caching, force refresh, and helpful 404 private-repo hint', async () => {
    const storage = createMemoryStorage()
    let fetchCount = 0
    const mockFetch = (async () => {
      fetchCount++
      return new Response(
        JSON.stringify({
          tag_name: 'v0.4.2',
          name: 'v0.4.2 — 跨段选区、重写扩写与在线更新',
          published_at: '2026-12-06T12:00:00Z',
          body: '- 新增划选重写与扩写\n- 支持在线更新',
          html_url: 'https://github.com/fusangKBZ/dsh-docx-polisher/releases/tag/v0.4.2',
          assets: [
            {
              name: 'docx-polisher-0.4.2.tgz',
              browser_download_url: 'https://github.com/fusangKBZ/dsh-docx-polisher/releases/download/v0.4.2/docx-polisher-0.4.2.tgz',
              size: 130000,
            },
            {
              name: 'docx-polisher-wps-0.4.2.zip',
              browser_download_url: 'https://github.com/fusangKBZ/dsh-docx-polisher/releases/download/v0.4.2/docx-polisher-wps-0.4.2.zip',
              size: 175000,
            },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      )
    }) as unknown as typeof fetch

    const first = await checkGithubLatestRelease({
      currentVersion: '0.4.1',
      storage,
      fetchImpl: mockFetch,
    })
    expect(first.hasUpdate).toBe(true)
    expect(first.latestVersion).toBe('0.4.2')
    expect(first.asset?.name).toBe('docx-polisher-wps-0.4.2.zip')
    expect(first.fromCache).toBe(false)
    expect(fetchCount).toBe(1)

    // Subsequent non-forced check hits 12h cache without hitting network
    const cached = await checkGithubLatestRelease({
      currentVersion: '0.4.1',
      storage,
      fetchImpl: mockFetch,
    })
    expect(cached.fromCache).toBe(true)
    expect(fetchCount).toBe(1)

    // Force refresh bypasses cache
    const forced = await checkGithubLatestRelease({
      currentVersion: '0.4.2',
      force: true,
      storage,
      fetchImpl: mockFetch,
    })
    expect(forced.fromCache).toBe(false)
    expect(forced.hasUpdate).toBe(false)
    expect(fetchCount).toBe(2)

    // 404 yields clear private-repo guidance
    const notFoundFetch = (async () => new Response('Not Found', { status: 404 })) as unknown as typeof fetch
    await expect(
      checkGithubLatestRelease({ force: true, storage, fetchImpl: notFoundFetch }),
    ).rejects.toThrow('Private 私有状态')
  })

  it('performs end-to-end in-app WPS update via JSZip + wps.FileSystem and rejects invalid/fallback cases', async () => {
    const zip = new JSZip()
    zip.file('ribbon.xml', '<customUI />')
    zip.file('index.html', '<html>index</html>')
    zip.file('taskpane.html', '<html>taskpane</html>')
    zip.file('assets/app.js', 'console.log("0.4.2")')
    zip.file('icons/rewrite.svg', '<svg />')
    zip.file('install-scripts/install-wps-windows.ps1', '# skipped')
    zip.file('publish.xml', '# skipped')
    const zipBuf = await zip.generateAsync({ type: 'arraybuffer' })

    const dirs = new Set<string>(['C:/addons'])
    const files = new Map<string, string>([
      [
        'C:/addons/publish.xml',
        '<?xml version="1.0" encoding="UTF-8"?>\n<jsplugins>\n  <jsplugin type="wps" name="docx-polisher" url="file:///C:/addons/docx-polisher_0.4.1/" version="0.4.1" enable="enable_dev" install="null" />\n</jsplugins>',
      ],
    ])

    const mockHost: WpsGlobalHost = {
      FileSystem: {
        existsSync: p => dirs.has(p) || files.has(p),
        mkdirSync: p => {
          dirs.add(p)
        },
        readFileString: p => files.get(p) ?? '',
        writeFileString: (p, c) => {
          files.set(p, c)
        },
        writeAsBinaryString: (p, b) => {
          files.set(p, b)
        },
      },
    }

    const update: UpdateCheckResult = {
      repo: 'fusangKBZ/dsh-docx-polisher',
      currentVersion: '0.4.1',
      latestVersion: '0.4.2',
      tagName: 'v0.4.2',
      releaseName: 'v0.4.2',
      publishedAt: '2026-12-06T12:00:00Z',
      releaseNotes: 'test',
      htmlUrl: 'https://github.com/fusangKBZ/dsh-docx-polisher/releases/tag/v0.4.2',
      hasUpdate: true,
      checkedAt: '2026-12-06T12:00:00Z',
      asset: {
        name: 'docx-polisher-wps-0.4.2.zip',
        downloadUrl: 'https://github.com/fusangKBZ/dsh-docx-polisher/releases/download/v0.4.2/docx-polisher-wps-0.4.2.zip',
        size: zipBuf.byteLength,
      },
    }

    let requestedUrl = ''
    const mockFetch = (async (url: string) => {
      requestedUrl = url
      return new Response(zipBuf, { status: 200 })
    }) as unknown as typeof fetch

    const res = await performInAppWpsUpdate({
      update,
      mirrorPrefix: 'https://gh-proxy.com/',
      wpsHost: mockHost,
      locationHref: 'file:///C:/addons/docx-polisher_0.4.1/taskpane.html',
      fetchImpl: mockFetch,
    })

    expect(requestedUrl).toBe(
      'https://gh-proxy.com/https://github.com/fusangKBZ/dsh-docx-polisher/releases/download/v0.4.2/docx-polisher-wps-0.4.2.zip',
    )
    expect(res.installedVersion).toBe('0.4.2')
    expect(res.filesWritten).toBe(5)
    expect(files.get('C:/addons/docx-polisher_0.4.2/ribbon.xml')).toBe('<customUI />')
    expect(files.get('C:/addons/docx-polisher_0.4.2/assets/app.js')).toBe('console.log("0.4.2")')
    expect(files.has('C:/addons/docx-polisher_0.4.2/install-scripts/install-wps-windows.ps1')).toBe(false)
    expect(files.get('C:/addons/publish.xml')).toContain('docx-polisher_0.4.2/')
    expect(files.get('C:/addons/publish.xml')).toContain('version="0.4.2"')
    expect(Array.from(files.keys()).some(k => k.startsWith('C:/addons/publish.xml.bak-'))).toBe(true)

    // Fallback error when wps.FileSystem is unavailable
    await expect(
      performInAppWpsUpdate({
        update,
        wpsHost: {},
        locationHref: 'file:///C:/addons/docx-polisher_0.4.1/taskpane.html',
        fetchImpl: mockFetch,
      }),
    ).rejects.toBeInstanceOf(UpdaterFallbackError)

    // Zip-slip / absolute / drive-letter paths are rejected by path sanitizer
    expect(sanitizeZipEntryPath('../escape.txt')).toBeNull()
    expect(sanitizeZipEntryPath('assets/../../escape.txt')).toBeNull()
    expect(sanitizeZipEntryPath('/etc/passwd')).toBeNull()
    expect(sanitizeZipEntryPath('C:\\Windows\\evil.txt')).toBeNull()
    expect(sanitizeZipEntryPath('assets/app.js')).toBe('assets/app.js')

    // Incomplete archive missing required core files is rejected before writing
    const brokenZip = new JSZip()
    brokenZip.file('index.html', '<html/>')
    const brokenBuf = await brokenZip.generateAsync({ type: 'arraybuffer' })
    await expect(
      performInAppWpsUpdate({
        update,
        wpsHost: mockHost,
        locationHref: 'file:///C:/addons/docx-polisher_0.4.1/taskpane.html',
        fetchImpl: (async () => new Response(brokenBuf, { status: 200 })) as unknown as typeof fetch,
      }),
    ).rejects.toThrow('安装包缺少核心文件 ribbon.xml')

    // Fallback one-line commands include mirror prefix & target version
    const cmds = buildFallbackUpgradeCommands(update, 'https://gh-proxy.com/')
    expect(cmds.windowsPowerShell).toContain('https://gh-proxy.com/https://github.com/')
    expect(cmds.windowsPowerShell).toContain("-Version '0.4.2'")
    expect(cmds.linuxBash).toContain('install-wps-linux.sh')
  })
})
