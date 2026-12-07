import { useRef, useState } from 'react'
import {
  OPENAI_PROVIDER_PRESETS,
  testOpenAiConnection,
} from '@docx-polisher/core'
import {
  exportConfigBundle,
  importConfigBundle,
  type WpsAddinSettings,
} from '../settings-store.ts'
import {
  buildFallbackUpgradeCommands,
  checkGithubLatestRelease,
  getCurrentAddinVersion,
  openExternalUrl,
  performInAppWpsUpdate,
  UpdaterFallbackError,
  type UpdateCheckResult,
} from '../updater.ts'

function formatBytes(size: number): string {
  if (!size || size <= 0) return ''
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / (1024 * 1024)).toFixed(2)} MB`
}

export function SettingsTab(props: {
  settings: WpsAddinSettings
  updateInfo: UpdateCheckResult | null
  onUpdateInfoChange: (next: UpdateCheckResult | null) => void
  onChange: (next: WpsAddinSettings) => void
  onReloadTemplates: () => Promise<void>
  onNotify: (kind: 'info' | 'success' | 'error', text: string) => void
}) {
  const [showKey, setShowKey] = useState(false)
  const [testing, setTesting] = useState(false)
  const [checkingUpdate, setCheckingUpdate] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [updateStageText, setUpdateStageText] = useState('')
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null)
  const [installedVersion, setInstalledVersion] = useState<string | null>(null)
  const importRef = useRef<HTMLInputElement | null>(null)
  const currentVersion = getCurrentAddinVersion()

  const handlePreset = (presetId: string) => {
    const preset = OPENAI_PROVIDER_PRESETS.find(p => p.id === presetId)
    if (!preset) return
    props.onChange({
      ...props.settings,
      presetId: preset.id,
      providerName: preset.label,
      baseUrl: preset.baseUrl,
      model: preset.defaultModel,
    })
  }

  const handleTest = async () => {
    setTesting(true)
    try {
      const res = await testOpenAiConnection(props.settings)
      props.onNotify('success', `连接成功！模型 ${res.model} 耗时 ${res.latencyMs}ms（回复：${res.reply}）`)
    } catch (err) {
      props.onNotify('error', err instanceof Error ? err.message : String(err))
    } finally {
      setTesting(false)
    }
  }

  const handleExport = async () => {
    const json = await exportConfigBundle()
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'docx-polisher-wps-config.json'
    a.click()
    URL.revokeObjectURL(url)
    props.onNotify('success', '已导出配置与自定义模板（API Key 已自动脱敏）')
  }

  const handleImport = async (file: File | undefined) => {
    if (!file) return
    try {
      const text = await file.text()
      const merged = await importConfigBundle(text)
      props.onChange(merged)
      await props.onReloadTemplates()
      props.onNotify('success', '已导入配置与自定义模板')
    } catch (err) {
      props.onNotify('error', err instanceof Error ? err.message : String(err))
    }
  }

  const handleCheckUpdate = async () => {
    setCheckingUpdate(true)
    setFallbackNotice(null)
    try {
      const res = await checkGithubLatestRelease({
        repo: props.settings.githubRepo,
        force: true,
      })
      props.onUpdateInfoChange(res)
      if (res.hasUpdate) {
        props.onNotify('info', `发现新版本 v${res.latestVersion}（当前 v${res.currentVersion}）`)
      } else {
        props.onNotify('success', `当前已是最新版本（v${res.currentVersion}）`)
      }
    } catch (err) {
      props.onNotify('error', err instanceof Error ? err.message : String(err))
    } finally {
      setCheckingUpdate(false)
    }
  }

  const handleInAppUpdate = async () => {
    if (!props.updateInfo) return
    setUpdating(true)
    setFallbackNotice(null)
    setUpdateStageText('准备在线更新...')
    try {
      const res = await performInAppWpsUpdate({
        update: props.updateInfo,
        mirrorPrefix: props.settings.githubMirrorPrefix,
        onProgress: (_stage, detail) => setUpdateStageText(detail),
      })
      setInstalledVersion(res.installedVersion)
      props.onNotify(
        'success',
        `已在线安装 v${res.installedVersion}（写入 ${res.filesWritten} 个文件并更新 publish.xml），请完全关闭并重启 WPS 生效`,
      )
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      if (err instanceof UpdaterFallbackError) {
        setFallbackNotice(msg)
        props.onNotify('info', msg)
      } else {
        props.onNotify('error', msg)
      }
    } finally {
      setUpdating(false)
      setUpdateStageText('')
    }
  }

  const copyCommand = async (cmd: string, label: string) => {
    try {
      await navigator.clipboard.writeText(cmd)
      props.onNotify('success', `已复制 ${label}，粘贴到终端回车即可自动完成升级`)
    } catch {
      props.onNotify('error', '当前 WebView 限制了剪贴板访问，请手动选中复制下方命令')
    }
  }

  const fallbackCmds = props.updateInfo
    ? buildFallbackUpgradeCommands(props.updateInfo, props.settings.githubMirrorPrefix)
    : null

  return (
    <>
      <div className="wps-card">
        <div className="wps-section-title">
          <span>大模型接口配置（OpenAI 兼容）</span>
        </div>

        <div className="wps-field">
          <label>快捷预设</label>
          <select
            className="wps-select"
            value={props.settings.presetId}
            onChange={e => handlePreset(e.target.value)}
          >
            {OPENAI_PROVIDER_PRESETS.map(p => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <div className="wps-field">
          <label>API Base URL</label>
          <input
            className="wps-input"
            value={props.settings.baseUrl}
            onChange={e => props.onChange({ ...props.settings, baseUrl: e.target.value })}
            placeholder="https://api.deepseek.com/v1"
          />
        </div>

        <div className="wps-field">
          <label>API Key（仅保存在本机浏览器/WPS 存储中）</label>
          <div className="wps-row" style={{ flexWrap: 'nowrap' }}>
            <input
              className="wps-input"
              type={showKey ? 'text' : 'password'}
              value={props.settings.apiKey}
              onChange={e => props.onChange({ ...props.settings, apiKey: e.target.value })}
              placeholder="sk-...（本地 Ollama 可留空）"
            />
            <button type="button" className="wps-btn sm" onClick={() => setShowKey(v => !v)}>
              {showKey ? '隐藏' : '显示'}
            </button>
          </div>
        </div>

        <div className="wps-field">
          <label>模型名称（Model）</label>
          <input
            className="wps-input"
            value={props.settings.model}
            onChange={e => props.onChange({ ...props.settings, model: e.target.value })}
            placeholder="deepseek-chat"
          />
        </div>

        <button
          type="button"
          className="wps-btn primary"
          disabled={testing}
          onClick={() => void handleTest()}
        >
          {testing ? '测试连通性中...' : '测试模型连通性'}
        </button>
      </div>

      <div className="wps-card">
        <div className="wps-section-title">
          <span>审校偏好与配置迁移</span>
        </div>

        <div className="wps-field">
          <label>WPS 修订 / 批注作者名</label>
          <input
            className="wps-input"
            value={props.settings.authorName}
            onChange={e => props.onChange({ ...props.settings, authorName: e.target.value })}
            placeholder="WPS公文助手"
          />
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}>
          <input
            type="checkbox"
            checked={props.settings.autoSyncSelection}
            onChange={e => props.onChange({ ...props.settings, autoSyncSelection: e.target.checked })}
          />
          在「选区审校」页自动同步 WPS 划选文本
        </label>

        <div className="wps-row">
          <button type="button" className="wps-btn sm" onClick={() => void handleExport()}>
            导出配置与模板 JSON
          </button>
          <button type="button" className="wps-btn sm" onClick={() => importRef.current?.click()}>
            导入配置 JSON
          </button>
          <input
            ref={importRef}
            type="file"
            accept=".json"
            style={{ display: 'none' }}
            onChange={e => {
              void handleImport(e.target.files?.[0])
              e.target.value = ''
            }}
          />
        </div>
      </div>

      <div className="wps-card">
        <div className="wps-section-title">
          <span>版本检测与在线更新（v{currentVersion}）</span>
          <button
            type="button"
            className="wps-btn sm"
            disabled={checkingUpdate || updating}
            onClick={() => void handleCheckUpdate()}
          >
            {checkingUpdate ? '检查中...' : '检查更新'}
          </button>
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}>
          <input
            type="checkbox"
            checked={props.settings.autoCheckUpdates}
            onChange={e => props.onChange({ ...props.settings, autoCheckUpdates: e.target.checked })}
          />
          启动时自动静默检查 GitHub 新版本（每 12 小时缓存一次）
        </label>

        <div className="wps-field">
          <label>GitHub 下载镜像 / 代理前缀（可选，留空直连 GitHub）</label>
          <input
            className="wps-input"
            value={props.settings.githubMirrorPrefix}
            onChange={e => props.onChange({ ...props.settings, githubMirrorPrefix: e.target.value })}
            placeholder="例如 https://gh-proxy.com/（网络直连顺畅可留空）"
          />
        </div>

        {props.updateInfo && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ fontSize: '12px', color: '#334155', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px' }}>
              <span>
                {props.updateInfo.hasUpdate ? (
                  <>
                    发现新版本 <strong>v{props.updateInfo.latestVersion}</strong>
                    {props.updateInfo.asset?.size ? `（${formatBytes(props.updateInfo.asset.size)}）` : ''}
                  </>
                ) : (
                  <>已是最新版本（v{props.updateInfo.latestVersion}）</>
                )}
              </span>
              <span style={{ color: '#64748b', fontSize: '11px' }}>
                检查于 {new Date(props.updateInfo.checkedAt).toLocaleString()}
              </span>
            </div>

            {props.updateInfo.releaseNotes && (
              <pre className="wps-release-notes">{props.updateInfo.releaseNotes}</pre>
            )}

            {installedVersion && (
              <div style={{ fontSize: '12px', color: '#0f766e', background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '6px', padding: '7px 9px' }}>
                已完成 v{installedVersion} 在线写入并更新 <code>publish.xml</code>；完全关闭并重新打开 WPS 后即切换至新版本（已有 API Key 与模板自动保留）。
              </div>
            )}

            {props.updateInfo.hasUpdate && (
              <>
                <button
                  type="button"
                  className="wps-btn primary"
                  disabled={updating}
                  onClick={() => void handleInAppUpdate()}
                >
                  {updating ? (updateStageText || '在线更新中...') : `一键在线更新至 v${props.updateInfo.latestVersion}`}
                </button>

                {fallbackNotice && (
                  <div style={{ fontSize: '11.5px', color: '#92400e', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '6px', padding: '7px 9px' }}>
                    {fallbackNotice}
                  </div>
                )}

                {fallbackCmds && (
                  <div className="wps-row">
                    <button
                      type="button"
                      className="wps-btn sm"
                      onClick={() => void copyCommand(fallbackCmds.windowsPowerShell, 'Windows PowerShell 升级命令')}
                    >
                      复制 Win 一键升级命令
                    </button>
                    <button
                      type="button"
                      className="wps-btn sm"
                      onClick={() => void copyCommand(fallbackCmds.linuxBash, 'Linux / 信创升级命令')}
                    >
                      复制 Linux 升级命令
                    </button>
                    <button
                      type="button"
                      className="wps-btn sm"
                      onClick={() => openExternalUrl(fallbackCmds.downloadUrl)}
                    >
                      下载安装包
                    </button>
                    <button
                      type="button"
                      className="wps-btn sm"
                      onClick={() => openExternalUrl(props.updateInfo!.htmlUrl)}
                    >
                      查看 Release
                    </button>
                  </div>
                )}
              </>
            )}

            {!props.updateInfo.hasUpdate && (
              <div className="wps-row">
                <button
                  type="button"
                  className="wps-btn sm"
                  onClick={() => openExternalUrl(props.updateInfo!.htmlUrl)}
                >
                  查看 GitHub Release 页面
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  )
}
