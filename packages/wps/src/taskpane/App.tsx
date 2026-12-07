import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  GBT9704_TEMPLATE,
  type FormatTemplate,
  type OptimizeMode,
} from '@docx-polisher/core'
import {
  createBrowserTemplateRegistry,
  loadWpsSettings,
  saveWpsSettings,
  type WpsAddinSettings,
} from '../settings-store.ts'
import {
  checkGithubLatestRelease,
  type UpdateCheckResult,
} from '../updater.ts'
import { getWpsBridge, setCurrentTaskPaneWidth } from '../wps-bridge.ts'
import {
  RIBBON_CMD_STORAGE_KEY,
  type RibbonCommandPayload,
  type TaskPaneTabId,
} from '../wps-types.ts'
import { FormatTab } from './FormatTab.tsx'
import { ReviewTab } from './ReviewTab.tsx'
import { SelectionTab } from './SelectionTab.tsx'
import { SettingsTab } from './SettingsTab.tsx'
import { TitlePolishTab } from './TitlePolishTab.tsx'
import { TypoCheckTab } from './TypoCheckTab.tsx'

function initialTabFromHash(): TaskPaneTabId {
  const m = /tab=(typo|title-polish|selection|review|format|settings)/.exec(window.location.hash)
  return (m?.[1] as TaskPaneTabId | undefined) ?? 'typo'
}

export function App() {
  const bridge = useMemo(() => getWpsBridge(), [])
  const templateRegistry = useMemo(() => createBrowserTemplateRegistry(), [])

  const [tab, setTab] = useState<TaskPaneTabId>(initialTabFromHash)
  const [settings, setSettings] = useState<WpsAddinSettings>(() => loadWpsSettings())
  const [templates, setTemplates] = useState<FormatTemplate[]>([GBT9704_TEMPLATE])
  const [activeTemplateId, setActiveTemplateId] = useState<string>('gbt9704')
  const [docInfo, setDocInfo] = useState(() => {
    try {
      return bridge.getDocumentInfo()
    } catch {
      return { name: '未打开文档', fullName: '', paragraphCount: 0, isMock: !bridge.isRealWps }
    }
  })
  const [toast, setToast] = useState<{ kind: 'info' | 'success' | 'error'; text: string } | null>(null)
  const [updateInfo, setUpdateInfo] = useState<UpdateCheckResult | null>(null)
  const [widePane, setWidePane] = useState(false)
  const [typoTrigger, setTypoTrigger] = useState<{ seq: number } | null>(null)
  const [titlePolishTrigger, setTitlePolishTrigger] = useState<{ seq: number } | null>(null)
  const [selectionTrigger, setSelectionTrigger] = useState<{ seq: number; mode: OptimizeMode } | null>(null)
  const [reviewTrigger, setReviewTrigger] = useState<{ seq: number; mode: OptimizeMode } | null>(null)
  const [formatTrigger, setFormatTrigger] = useState<{ seq: number; action: 'inspect' | 'quick-fix' } | null>(null)
  const lastCmdIdRef = useRef<number>(0)

  const toggleWidePane = () => {
    const next = !widePane
    setWidePane(next)
    const ok = setCurrentTaskPaneWidth(next ? 680 : 500)
    if (!ok && !docInfo.isMock) {
      notify('info', '当前 WPS 版本不支持脚本调整窗格宽度，可拖动左边缘自由拉宽以获得更佳并排预览效果')
    }
  }

  const notify = useCallback((kind: 'info' | 'success' | 'error', text: string) => {
    setToast({ kind, text })
  }, [])

  const reloadTemplates = useCallback(async () => {
    templateRegistry.invalidateCache()
    const list = await templateRegistry.list()
    setTemplates(list.templates)
    setActiveTemplateId(list.activeTemplateId)
  }, [templateRegistry])

  useEffect(() => {
    void reloadTemplates()
  }, [reloadTemplates])

  useEffect(() => {
    if (!settings.autoCheckUpdates) return
    let cancelled = false
    void checkGithubLatestRelease({
      repo: settings.githubRepo,
      force: false,
    })
      .then(res => {
        if (!cancelled) setUpdateInfo(res)
      })
      .catch(() => {
        // Silent background check: ignore offline/private errors without disturbing editing
      })
    return () => {
      cancelled = true
    }
  }, [settings.autoCheckUpdates, settings.githubRepo])

  const refreshDocInfo = useCallback(() => {
    try {
      const next = bridge.getDocumentInfo()
      setDocInfo(prev =>
        prev.name === next.name &&
        prev.fullName === next.fullName &&
        prev.paragraphCount === next.paragraphCount &&
        prev.isMock === next.isMock
          ? prev
          : next,
      )
    } catch {
      setDocInfo(prev =>
        prev.name === '未检测到活动文档' && prev.paragraphCount === 0
          ? prev
          : { name: '未检测到活动文档', fullName: '', paragraphCount: 0, isMock: !bridge.isRealWps },
      )
    }
  }, [bridge])

  const consumeRibbonCommand = useCallback((raw: string | null) => {
    if (!raw) return
    try {
      const cmd = JSON.parse(raw) as RibbonCommandPayload
      if (!cmd || typeof cmd.id !== 'number' || cmd.id <= lastCmdIdRef.current) return
      lastCmdIdRef.current = cmd.id
      setTab(cmd.tab)
      refreshDocInfo()
      if (cmd.action === 'typo-check') {
        setTypoTrigger({ seq: cmd.id })
      } else if (cmd.action === 'title-polish') {
        setTitlePolishTrigger({ seq: cmd.id })
      } else if (cmd.action === 'selection-ai' && cmd.mode) {
        setSelectionTrigger({ seq: cmd.id, mode: cmd.mode })
      } else if (cmd.action === 'full-review') {
        setReviewTrigger({ seq: cmd.id, mode: cmd.mode ?? 'polish' })
      } else if (cmd.action === 'inspect' || cmd.action === 'quick-fix') {
        setFormatTrigger({ seq: cmd.id, action: cmd.action })
      }
    } catch {
      // ignore malformed payloads
    }
  }, [refreshDocInfo])

  useEffect(() => {
    // Check pending ribbon command on mount & listen for cross-window storage updates
    try {
      consumeRibbonCommand(localStorage.getItem(RIBBON_CMD_STORAGE_KEY))
      consumeRibbonCommand(window.wps?.PluginStorage?.getItem(RIBBON_CMD_STORAGE_KEY) ?? null)
    } catch {
      // ignore
    }
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === RIBBON_CMD_STORAGE_KEY) {
        consumeRibbonCommand(ev.newValue)
      }
    }
    window.addEventListener('storage', onStorage)
    // Fallback poll for WPS builds where PluginStorage does not emit DOM storage events,
    // and lightweight active-document sync when the user switches WPS document tabs
    let tick = 0
    const poll = window.setInterval(() => {
      try {
        consumeRibbonCommand(window.wps?.PluginStorage?.getItem(RIBBON_CMD_STORAGE_KEY) ?? null)
      } catch {
        // ignore
      }
      tick++
      if (bridge.isRealWps && tick % 3 === 0) {
        refreshDocInfo()
      }
    }, 600)
    return () => {
      window.removeEventListener('storage', onStorage)
      window.clearInterval(poll)
    }
  }, [bridge.isRealWps, consumeRibbonCommand, refreshDocInfo])

  const activeTemplate = useMemo(
    () => templates.find(t => t.id === activeTemplateId) ?? templates[0] ?? GBT9704_TEMPLATE,
    [activeTemplateId, templates],
  )

  const handleSettingsChange = (next: WpsAddinSettings) => {
    setSettings(next)
    saveWpsSettings(next)
  }

  return (
    <div className="wps-shell">
      <header className="wps-header">
        <div className="wps-header-top">
          <div className="wps-brand">
            <span>公文润色审校</span>
            <span className={`wps-badge ${docInfo.isMock ? 'mock' : 'live'}`}>
              {docInfo.isMock ? '预览' : '已连接'}
            </span>
            {updateInfo?.hasUpdate && (
              <button
                type="button"
                className="wps-badge update"
                title={`发现新版本 v${updateInfo.latestVersion}，点击前往在线更新`}
                onClick={() => setTab('settings')}
              >
                新版本 v{updateInfo.latestVersion}
              </button>
            )}
          </div>
          <div className="wps-row">
            <button
              type="button"
              className={`wps-btn sm ${widePane ? 'primary' : ''}`}
              title="切换宽屏并排预览宽度"
              onClick={toggleWidePane}
            >
              {widePane ? '标准宽' : '宽屏并排'}
            </button>
            <button type="button" className="wps-btn sm" onClick={refreshDocInfo}>
              刷新
            </button>
          </div>
        </div>
        <div className="wps-doc-meta" title={docInfo.fullName || docInfo.name}>
          {docInfo.name} · {docInfo.paragraphCount} 段 · {activeTemplate.name}
        </div>
      </header>

      <nav className="wps-tabs">
        {(
          [
            ['typo', '错字语法'],
            ['title-polish', '标题润色'],
            ['selection', '选区审校'],
            ['review', '全篇审阅'],
            ['format', '规范排版'],
            ['settings', '设置'],
          ] as Array<[TaskPaneTabId, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`wps-tab ${tab === id ? 'active' : ''}`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      {toast && (
        <div className={`wps-toast ${toast.kind}`}>
          <span>{toast.text}</span>
          <button
            type="button"
            style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'inherit', fontWeight: 700 }}
            onClick={() => setToast(null)}
          >
            ×
          </button>
        </div>
      )}

      <main className="wps-body">
        {tab === 'typo' && (
          <TypoCheckTab
            bridge={bridge}
            template={activeTemplate}
            settings={settings}
            triggerCheck={typoTrigger}
            onNotify={notify}
            onNeedSettings={() => setTab('settings')}
          />
        )}
        {tab === 'title-polish' && (
          <TitlePolishTab
            bridge={bridge}
            template={activeTemplate}
            settings={settings}
            triggerPolish={titlePolishTrigger}
            onNotify={notify}
            onNeedSettings={() => setTab('settings')}
          />
        )}
        {tab === 'selection' && (
          <SelectionTab
            bridge={bridge}
            template={activeTemplate}
            settings={settings}
            triggerMode={selectionTrigger}
            onNotify={notify}
            onNeedSettings={() => setTab('settings')}
            onRefreshDocInfo={refreshDocInfo}
          />
        )}
        {tab === 'review' && (
          <ReviewTab
            bridge={bridge}
            template={activeTemplate}
            settings={settings}
            triggerReview={reviewTrigger}
            onNotify={notify}
            onNeedSettings={() => setTab('settings')}
          />
        )}
        {tab === 'format' && (
          <FormatTab
            bridge={bridge}
            templates={templates}
            activeTemplate={activeTemplate}
            settings={settings}
            triggerFormat={formatTrigger}
            onSelectTemplate={async id => {
              await templateRegistry.setActive(id)
              setActiveTemplateId(id)
            }}
            onSaveTemplate={async tpl => {
              await templateRegistry.save(tpl)
              await reloadTemplates()
            }}
            onResetTemplate={async id => {
              await templateRegistry.resetBuiltin(id)
              await reloadTemplates()
            }}
            onDeleteTemplate={async id => {
              await templateRegistry.remove(id)
              await reloadTemplates()
            }}
            onNotify={notify}
          />
        )}
        {tab === 'settings' && (
          <SettingsTab
            settings={settings}
            updateInfo={updateInfo}
            onUpdateInfoChange={setUpdateInfo}
            onChange={handleSettingsChange}
            onReloadTemplates={reloadTemplates}
            onNotify={notify}
          />
        )}
      </main>
    </div>
  )
}
