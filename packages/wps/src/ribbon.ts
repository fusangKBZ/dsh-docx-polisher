import type { WpsGlobalHost } from './wps-bridge.ts'
import { RIBBON_CMD_STORAGE_KEY, type RibbonCommandPayload } from './wps-types.ts'

const TASKPANE_ID_KEY = 'docx_polisher_wps_taskpane_id'

interface RibbonControl {
  Id?: string
}

function getHost(): WpsGlobalHost | undefined {
  return window.wps
}

function getTaskPaneUrl(hashQuery?: string): string {
  const base = new URL('./taskpane.html', window.location.href).href
  return hashQuery ? `${base}#${hashQuery}` : base
}

function dispatchCommand(payload: Omit<RibbonCommandPayload, 'id'>): void {
  const full: RibbonCommandPayload = { id: Date.now(), ...payload }
  const serialized = JSON.stringify(full)
  try {
    localStorage.setItem(RIBBON_CMD_STORAGE_KEY, serialized)
  } catch {
    // ignore storage errors in restricted environments
  }
  try {
    getHost()?.PluginStorage?.setItem(RIBBON_CMD_STORAGE_KEY, serialized)
  } catch {
    // ignore
  }
}

function openOrShowTaskPane(toggleIfVisible: boolean, hashQuery?: string): void {
  const host = getHost()
  if (!host || typeof host.CreateTaskPane !== 'function') {
    // Browser fallback when opened outside WPS
    window.location.href = getTaskPaneUrl(hashQuery)
    return
  }

  let paneId: string | null = null
  try {
    paneId = host.PluginStorage?.getItem(TASKPANE_ID_KEY) ?? null
  } catch {
    paneId = null
  }

  let pane = null
  if (paneId && typeof host.GetTaskPane === 'function') {
    try {
      pane = host.GetTaskPane(paneId)
    } catch {
      pane = null
    }
  }
  if (!pane) {
    pane = host.CreateTaskPane(getTaskPaneUrl(hashQuery), '公文润色与规范审校')
    try {
      host.PluginStorage?.setItem(TASKPANE_ID_KEY, pane.ID)
    } catch {
      // ignore
    }
    try {
      // 2 = msoCTPDockPositionRight
      pane.DockPosition = 2
      pane.Width = 500
    } catch {
      // ignore on builds with fixed dock position
    }
    pane.Visible = true
    return
  }

  pane.Visible = toggleIfVisible ? !pane.Visible : true
}

let cachedRibbonUI: { InvalidateControl?(id: string): void } | undefined

export function getCachedRibbonUI(): { InvalidateControl?(id: string): void } | undefined {
  return cachedRibbonUI
}

export function OnAddinLoad(ribbonUI?: { InvalidateControl?(id: string): void }): boolean {
  if (ribbonUI) {
    cachedRibbonUI = ribbonUI
    const host = getHost()
    if (host) {
      try {
        if (!host.ribbonUI) {
          host.ribbonUI = ribbonUI
        }
      } catch {
        // Some WPS builds define window.wps.ribbonUI as a non-configurable native host property
      }
    }
  }
  return true
}

function OnAction(control?: RibbonControl): boolean {
  const id = control?.Id ?? ''
  switch (id) {
    case 'btnOpenPane':
      openOrShowTaskPane(true)
      break
    case 'btnTypoCheck':
      dispatchCommand({ tab: 'typo', action: 'typo-check', mode: 'typo' })
      openOrShowTaskPane(false, 'tab=typo')
      break
    case 'btnTitlePolish':
      dispatchCommand({ tab: 'title-polish', action: 'title-polish' })
      openOrShowTaskPane(false, 'tab=title-polish')
      break
    case 'btnPolish':
      dispatchCommand({ tab: 'selection', action: 'selection-ai', mode: 'polish' })
      openOrShowTaskPane(false, 'tab=selection')
      break
    case 'btnRewrite':
      dispatchCommand({ tab: 'selection', action: 'selection-ai', mode: 'rewrite' })
      openOrShowTaskPane(false, 'tab=selection')
      break
    case 'btnExpand':
      dispatchCommand({ tab: 'selection', action: 'selection-ai', mode: 'expand' })
      openOrShowTaskPane(false, 'tab=selection')
      break
    case 'btnProofread':
      dispatchCommand({ tab: 'selection', action: 'selection-ai', mode: 'proofread' })
      openOrShowTaskPane(false, 'tab=selection')
      break
    case 'btnVerify':
      dispatchCommand({ tab: 'selection', action: 'selection-ai', mode: 'verify' })
      openOrShowTaskPane(false, 'tab=selection')
      break
    case 'btnFullReview':
      dispatchCommand({ tab: 'review', action: 'full-review', mode: 'polish' })
      openOrShowTaskPane(false, 'tab=review')
      break
    case 'btnInspect':
      dispatchCommand({ tab: 'format', action: 'inspect' })
      openOrShowTaskPane(false, 'tab=format')
      break
    case 'btnQuickFix':
      dispatchCommand({ tab: 'format', action: 'quick-fix' })
      openOrShowTaskPane(false, 'tab=format')
      break
    case 'btnSettings':
      dispatchCommand({ tab: 'settings', action: 'open' })
      openOrShowTaskPane(false, 'tab=settings')
      break
    default:
      openOrShowTaskPane(false)
      break
  }
  return true
}

function GetEnabled(): boolean {
  return true
}

function GetImage(control?: RibbonControl): string {
  const id = control?.Id ?? ''
  switch (id) {
    case 'btnOpenPane':
      return 'icons/pane.svg'
    case 'btnTypoCheck':
      return 'icons/typo.svg'
    case 'btnTitlePolish':
      return 'icons/title-polish.svg'
    case 'btnPolish':
      return 'icons/polish.svg'
    case 'btnRewrite':
      return 'icons/rewrite.svg'
    case 'btnExpand':
      return 'icons/expand.svg'
    case 'btnProofread':
      return 'icons/proofread.svg'
    case 'btnVerify':
      return 'icons/verify.svg'
    case 'btnFullReview':
      return 'icons/review.svg'
    case 'btnInspect':
      return 'icons/inspect.svg'
    case 'btnQuickFix':
      return 'icons/format.svg'
    case 'btnSettings':
      return 'icons/settings.svg'
    default:
      return 'icons/pane.svg'
  }
}

// Expose global Ribbon callbacks required by WPS ribbon.xml
if (typeof window !== 'undefined') {
  const win = window as unknown as Record<string, unknown>
  win.OnAddinLoad = OnAddinLoad
  win.OnAction = OnAction
  win.GetEnabled = GetEnabled
  win.GetImage = GetImage
}
