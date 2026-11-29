import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { diffChars } from 'diff'
import { renderAsync } from 'docx-preview'
import type { BetterSidebarService } from 'dsh-better-sidebar'
import type { DiagnosticItem, InspectResult, OptimizeMode, ParsedParagraph } from '@docx-polisher/core'
import { createDocxPolisherApi } from './api-client.ts'
import {
  SelectionPopover,
  type StagedRevisionDraft,
  type TextSelectionInfo,
} from './SelectionPopover.tsx'
import { ensurePolisherStyles } from './styles.ts'

export const WORKBENCH_TAB_ID = 'docx-polisher:workbench'

export interface DocxReviewerProps {
  sidebar?: BetterSidebarService
  scope: { sessionId: string; cwd?: string }
  path: string
  title?: string
}

type ReviewerViewMode = 'word' | 'side-by-side' | 'annotate'

interface MarginAnchor {
  key: string
  paragraphIndex: number
}

const DOCX_RENDER_BASE_OPTS = {
  inWrapper: true,
  ignoreWidth: false,
  ignoreHeight: false,
  ignoreFonts: false,
  breakPages: true,
  renderHeaders: true,
  renderFooters: true,
  renderFootnotes: true,
  renderEndnotes: true,
  renderComments: false,
  useBase64URL: true,
} as const

function normalizeMatchText(s: string): string {
  return s.replace(/\s+/g, '')
}

function getDomParaNormText(el: HTMLElement, excludeTag?: 'DEL' | 'INS'): string {
  let out = ''
  const walk = (node: Node): void => {
    if (node.nodeType === 3) {
      out += node.textContent ?? ''
      return
    }
    if (node.nodeType === 1) {
      const tag = (node as HTMLElement).tagName
      if (excludeTag && tag === excludeTag) return
      for (let c = node.firstChild; c != null; c = c.nextSibling) walk(c)
    }
  }
  walk(el)
  return normalizeMatchText(out)
}

function flashElement(el: HTMLElement): void {
  el.classList.remove('dp-flash-target')
  void el.offsetWidth
  el.classList.add('dp-flash-target')
}

function scrollElementInContainer(
  container: HTMLElement | null,
  target: HTMLElement | null,
  topOffsetRatio = 0.22,
  minOffset = 14,
  maxOffset = 130,
): void {
  if (!container || !target) return
  const cRect = container.getBoundingClientRect()
  const tRect = target.getBoundingClientRect()
  const desiredTop = Math.min(maxOffset, Math.max(minOffset, cRect.height * topOffsetRatio))
  const delta = tRect.top - cRect.top - desiredTop
  container.scrollTo({
    top: Math.max(0, container.scrollTop + delta),
    behavior: 'smooth',
  })
}

/**
 * Align rendered docx-preview <p> elements inside section.docx > article with
 * document.xml body paragraphIndex values, gracefully handling paragraphs split
 * across page breaks (<w:lastRenderedPageBreak/>) and duplicate lead-in prefixes.
 */
function buildParagraphDomMap(
  container: HTMLElement | null,
  paragraphs: readonly ParsedParagraph[],
  drafts: readonly StagedRevisionDraft[],
): Map<number, HTMLElement> {
  const map = new Map<number, HTMLElement>()
  if (!container || paragraphs.length === 0) return map

  let domParas = Array.from(container.querySelectorAll<HTMLElement>('section.docx > article > p'))
  if (domParas.length === 0) {
    domParas = Array.from(container.querySelectorAll<HTMLElement>('p'))
  }
  for (const el of domParas) {
    delete el.dataset.dpParaIndex
    el.classList.remove('dp-linked-para', 'dp-linked-para-active')
  }

  const domItems = domParas.map(el => ({
    el,
    orig: getDomParaNormText(el, 'INS'),
    rev: getDomParaNormText(el, 'DEL'),
  }))

  const draftByPara = new Map<number, StagedRevisionDraft>()
  for (const d of drafts) {
    if (!d.commentOnly && !draftByPara.has(d.paragraphIndex)) {
      draftByPara.set(d.paragraphIndex, d)
    }
  }

  const expectedFor = (p: ParsedParagraph): string[] => {
    const candidates = new Set<string>()
    const push = (v?: string): void => {
      if (!v) return
      const n = normalizeMatchText(v)
      if (n) candidates.add(n)
    }
    push(p.originalText)
    push(p.revisedText)
    push(p.text)
    const draft = draftByPara.get(p.index)
    if (draft) {
      push(draft.originalText)
      push(draft.suggestedText)
      if (draft.targetSpan && p.text.includes(draft.targetSpan)) {
        push(p.text.replace(draft.targetSpan, draft.suggestedText))
      }
    }
    return Array.from(candidates)
  }

  const matchScore = (item: { orig: string; rev: string }, expected: readonly string[]): number => {
    for (const exp of expected) {
      if (item.orig === exp || item.rev === exp) return 3
    }
    for (const exp of expected) {
      if (
        (item.orig.length >= 4 && exp.startsWith(item.orig)) ||
        (item.rev.length >= 4 && exp.startsWith(item.rev))
      ) {
        return 2
      }
    }
    for (const exp of expected) {
      if (
        (item.orig.length >= 8 && exp.includes(item.orig)) ||
        (item.rev.length >= 8 && exp.includes(item.rev)) ||
        (exp.length >= 8 && (item.orig.includes(exp) || item.rev.includes(exp)))
      ) {
        return 1
      }
    }
    return 0
  }

  let domCursor = 0
  for (let i = 0; i < paragraphs.length; i++) {
    const p = paragraphs[i]!
    const expected = expectedFor(p)
    if (expected.length === 0) {
      if (domCursor < domItems.length && domItems[domCursor]!.orig === '' && domItems[domCursor]!.rev === '') {
        domItems[domCursor]!.el.dataset.dpParaIndex = String(p.index)
        map.set(p.index, domItems[domCursor]!.el)
        domCursor++
      }
      continue
    }

    let foundIdx = -1
    const windowEnd = Math.min(domItems.length, domCursor + 18)
    for (let j = domCursor; j < windowEnd; j++) {
      const score = matchScore(domItems[j]!, expected)
      if (score >= 2) {
        foundIdx = j
        break
      }
      if (score === 1 && foundIdx < 0) foundIdx = j
    }
    if (foundIdx < 0) {
      for (let j = windowEnd; j < domItems.length; j++) {
        if (matchScore(domItems[j]!, expected) >= 2) {
          foundIdx = j
          break
        }
      }
    }

    if (foundIdx >= 0) {
      const matched = domItems[foundIdx]!
      matched.el.dataset.dpParaIndex = String(p.index)
      map.set(p.index, matched.el)
      domCursor = foundIdx + 1

      // Tag continuation <p> fragments if docx-preview split this paragraph across a page break
      const maxExpLen = Math.max(...expected.map(s => s.length))
      const nextExpected = i + 1 < paragraphs.length ? expectedFor(paragraphs[i + 1]!) : []
      let coveredLen = Math.max(matched.orig.length, matched.rev.length)
      while (domCursor < domItems.length && coveredLen < maxExpLen) {
        const nextItem = domItems[domCursor]!
        if (!nextItem.orig && !nextItem.rev) break
        if (nextExpected.length > 0 && matchScore(nextItem, nextExpected) >= 2) break
        const continuesCurrent = expected.some(
          exp =>
            (nextItem.orig.length >= 2 && exp.includes(nextItem.orig)) ||
            (nextItem.rev.length >= 2 && exp.includes(nextItem.rev)),
        )
        if (!continuesCurrent) break
        nextItem.el.dataset.dpParaIndex = String(p.index)
        coveredLen += Math.max(nextItem.orig.length, nextItem.rev.length)
        domCursor++
      }
    }
  }

  return map
}

function scrollHighlightParagraphInDocx(
  container: HTMLElement | null,
  excerpt?: string,
  scrollContainer?: HTMLElement | null,
): void {
  if (!container || !excerpt) return
  const needle = normalizeMatchText(excerpt).slice(0, 18)
  if (!needle) return
  const candidates = container.querySelectorAll('p, td, li')
  for (const el of Array.from(candidates)) {
    const text = normalizeMatchText(el.textContent ?? '')
    if (text.includes(needle)) {
      const htmlEl = el as HTMLElement
      if (scrollContainer) {
        scrollElementInContainer(scrollContainer, htmlEl, 0.24, 24, 140)
      } else {
        htmlEl.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
      flashElement(htmlEl)
      return
    }
  }
}

export function DocxReviewer(props: DocxReviewerProps): React.ReactElement {
  const { sidebar, scope, path } = props
  const api = useMemo(() => createDocxPolisherApi(sidebar), [sidebar])

  const [viewMode, setViewMode] = useState<ReviewerViewMode>('word')
  const [showChanges, setShowChanges] = useState(true)
  const [showMargin, setShowMargin] = useState(true)
  const [activePath, setActivePath] = useState(path)
  const [optimizedPath, setOptimizedPath] = useState<string | null>(null)
  const [zoom, setZoom] = useState(85)
  const [dualZoom, setDualZoom] = useState(65)
  const [cacheBust, setCacheBust] = useState(1)
  const [report, setReport] = useState<InspectResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [aiBusy, setAiBusy] = useState(false)
  const [applyingDrafts, setApplyingDrafts] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [selection, setSelection] = useState<TextSelectionInfo | null>(null)
  const [drafts, setDrafts] = useState<StagedRevisionDraft[]>([])
  const [syncMargin, setSyncMargin] = useState(true)
  const [activeParaIndex, setActiveParaIndex] = useState<number | null>(null)
  const [activeCardKey, setActiveCardKey] = useState<string | null>(null)
  const [expandedDiffIds, setExpandedDiffIds] = useState<Set<string>>(() => new Set())
  const [renderTick, setRenderTick] = useState(0)

  // Authentic docx-preview DOM containers & independent scroll panes
  const singleHostRef = useRef<HTMLDivElement | null>(null)
  const mainScrollRef = useRef<HTMLDivElement | null>(null)
  const marginScrollRef = useRef<HTMLDivElement | null>(null)
  const leftOrigHostRef = useRef<HTMLDivElement | null>(null)
  const rightRevHostRef = useRef<HTMLDivElement | null>(null)
  const leftScrollRef = useRef<HTMLDivElement | null>(null)
  const rightScrollRef = useRef<HTMLDivElement | null>(null)
  const syncingScrollRef = useRef<'left' | 'right' | null>(null)

  // Paragraph <-> Margin card alignment refs
  const paraDomMapRef = useRef<Map<number, HTMLElement>>(new Map())
  const cardDomMapRef = useRef<Map<string, HTMLElement>>(new Map())
  const scrollSpyRafRef = useRef<number | null>(null)
  const suppressLeftSyncUntilRef = useRef(0)
  const manualMarginModeRef = useRef(false)
  const activeCardKeyRef = useRef<string | null>(null)
  activeCardKeyRef.current = activeCardKey
  const reportRef = useRef<InspectResult | null>(report)
  reportRef.current = report
  const draftsRef = useRef<StagedRevisionDraft[]>(drafts)
  draftsRef.current = drafts

  useEffect(() => {
    ensurePolisherStyles()
  }, [])

  useEffect(() => {
    setActivePath(path)
    setOptimizedPath(null)
    setSelection(null)
    setDrafts([])
    setActiveParaIndex(null)
    setActiveCardKey(null)
    setExpandedDiffIds(new Set())
  }, [path])

  const loadInspect = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const inspectRes = await api.inspectDoc(scope.sessionId, activePath, undefined, scope.cwd)
      setReport(inspectRes)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }, [api, scope.sessionId, scope.cwd, activePath, cacheBust])

  useEffect(() => {
    void loadInspect()
  }, [loadInspect])

  const buildRevisedBytes = useCallback(async (includeChanges: boolean): Promise<ArrayBuffer> => {
    const activeDrafts = includeChanges ? drafts.filter(d => !d.commentOnly) : []
    if (activeDrafts.length > 0) {
      return api.fetchDraftPreviewBytes({
        sessionId: scope.sessionId,
        cwd: scope.cwd,
        sourcePath: activePath,
        templateId: report?.templateId,
        suggestions: activeDrafts.map(d => ({
          paragraphIndex: d.paragraphIndex,
          targetSpan: d.targetSpan,
          originalText: d.originalText,
          suggestedText: d.suggestedText,
          reason: d.reason,
          action: 'track-changes',
        })),
      })
    }
    return api.fetchDocxBytes(scope.sessionId, activePath, scope.cwd, cacheBust)
  }, [api, drafts, scope.sessionId, scope.cwd, activePath, report?.templateId, cacheBust])

  // Render authentic Word document in Single views ('word' and 'annotate')
  useEffect(() => {
    if (viewMode !== 'word' && viewMode !== 'annotate') return
    let cancelled = false

    const renderSingle = async (): Promise<void> => {
      try {
        const bytes = await buildRevisedBytes(showChanges)
        if (cancelled || !singleHostRef.current) return
        singleHostRef.current.innerHTML = ''
        await renderAsync(bytes, singleHostRef.current, undefined, {
          ...DOCX_RENDER_BASE_OPTS,
          renderChanges: showChanges,
        })
        if (cancelled || !singleHostRef.current) return
        paraDomMapRef.current = buildParagraphDomMap(
          singleHostRef.current,
          reportRef.current?.paragraphs ?? [],
          draftsRef.current,
        )
        setRenderTick(t => t + 1)
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err))
      }
    }

    void renderSingle()
    return () => { cancelled = true }
  }, [viewMode, showChanges, buildRevisedBytes])

  // Rebuild paragraph DOM map if inspect report arrives after renderAsync finished
  useEffect(() => {
    if ((viewMode !== 'word' && viewMode !== 'annotate') || !singleHostRef.current || !report) return
    if (singleHostRef.current.childElementCount === 0) return
    paraDomMapRef.current = buildParagraphDomMap(singleHostRef.current, report.paragraphs, drafts)
    setRenderTick(t => t + 1)
  }, [viewMode, report, drafts])

  // Render authentic dual Word documents in 'side-by-side' view (Left = clean pre-revision original; Right = Word with Track Changes & staged AI drafts)
  useEffect(() => {
    if (viewMode !== 'side-by-side') return
    let cancelled = false

    const renderDual = async (): Promise<void> => {
      try {
        const [origBytes, revBytes] = await Promise.all([
          api.fetchOriginalPreviewBytes({
            sessionId: scope.sessionId,
            cwd: scope.cwd,
            sourcePath: activePath,
          }),
          buildRevisedBytes(true),
        ])
        if (cancelled) return
        if (leftOrigHostRef.current) {
          leftOrigHostRef.current.innerHTML = ''
          await renderAsync(origBytes, leftOrigHostRef.current, undefined, {
            ...DOCX_RENDER_BASE_OPTS,
            renderChanges: false,
          })
        }
        if (rightRevHostRef.current) {
          rightRevHostRef.current.innerHTML = ''
          await renderAsync(revBytes, rightRevHostRef.current, undefined, {
            ...DOCX_RENDER_BASE_OPTS,
            renderChanges: true,
          })
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err))
      }
    }

    void renderDual()
    return () => { cancelled = true }
  }, [viewMode, api, scope.sessionId, scope.cwd, activePath, buildRevisedBytes])

  // Synchronized scrolling between Left (Original) and Right (Revised) Word panes
  const handleSyncedScroll = (source: 'left' | 'right'): void => {
    if (syncingScrollRef.current && syncingScrollRef.current !== source) return
    const from = source === 'left' ? leftScrollRef.current : rightScrollRef.current
    const to = source === 'left' ? rightScrollRef.current : leftScrollRef.current
    if (!from || !to) return
    const maxFrom = from.scrollHeight - from.clientHeight
    const maxTo = to.scrollHeight - to.clientHeight
    if (maxFrom <= 0 || maxTo <= 0) return
    syncingScrollRef.current = source
    to.scrollTop = (from.scrollTop / maxFrom) * maxTo
    window.requestAnimationFrame(() => {
      syncingScrollRef.current = null
    })
  }

  const openWorkbench = (subTab: 'inspect' | 'settings' | 'ai'): void => {
    if (!sidebar) {
      setError('未检测到 BetterSidebar 服务，请确认已启用 dsh-better-sidebar 插件')
      return
    }
    sidebar.openTab(
      {
        type: WORKBENCH_TAB_ID,
        title: 'Word 规范与润色',
        path: activePath,
        meta: { path: activePath, subTab },
      },
      scope,
    )
  }

  const handleRunFullAiDrafts = async (mode: OptimizeMode = 'polish'): Promise<void> => {
    if (!report) return
    setAiBusy(true)
    setError(null)
    try {
      const res = await api.optimizeDocument({
        sessionId: scope.sessionId,
        cwd: scope.cwd,
        path: activePath,
        templateId: report.templateId,
        mode,
      })
      const nextDrafts: StagedRevisionDraft[] = res.suggestions.map(s => ({
        id: s.id,
        paragraphIndex: s.paragraphIndex,
        targetSpan: s.targetSpan,
        originalText: s.originalText,
        suggestedText: s.suggestedText,
        mode: s.mode,
        reason: s.reason,
        findings: s.findings ?? [],
        commentOnly: s.commentOnly,
      }))
      setDrafts(nextDrafts)
      manualMarginModeRef.current = false
      setShowChanges(true)
      setShowMargin(true)
      const statInfo = res.analyzedParagraphs
        ? `已全篇分析全部 ${res.analyzedParagraphs} 段（共 ${res.batchCount ?? 1} 批），`
        : ''
      setToast(
        nextDrafts.length > 0
          ? `${statInfo}生成 ${nextDrafts.length} 条拟修订意见，已直接叠加到 Word 原版面中显示`
          : `${statInfo}当前文档表述已很规范`,
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setAiBusy(false)
    }
  }

  const handleOneClickFormatFix = async (): Promise<void> => {
    if (!report) return
    setApplyingDrafts(true)
    setError(null)
    try {
      const res = await api.applyChanges({
        sessionId: scope.sessionId,
        cwd: scope.cwd,
        sourcePath: activePath,
        templateId: report.templateId,
        applyFormatFixes: true,
        outputMode: 'track-changes',
        addFormatComments: true,
      })
      setOptimizedPath(res.outputPath)
      setActivePath(res.outputPath)
      setReport(res.inspectAfter)
      setCacheBust(c => c + 1)
      setToast(`已按「${report.templateName}」修复 ${res.formatFixesApplied} 项格式（评分 ${res.inspectAfter.score}/100）`)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setApplyingDrafts(false)
    }
  }

  const applyDraftList = async (
    items: readonly StagedRevisionDraft[],
    mode: 'track-changes' | 'comment-only' | 'replace',
    alsoFormat = false,
  ): Promise<void> => {
    if (!report || (items.length === 0 && !alsoFormat)) return
    setApplyingDrafts(true)
    setError(null)
    try {
      const res = await api.applyChanges({
        sessionId: scope.sessionId,
        cwd: scope.cwd,
        sourcePath: activePath,
        templateId: report.templateId,
        applyFormatFixes: alsoFormat,
        outputMode: mode === 'replace' ? 'clean' : 'track-changes',
        suggestions: items.map(d => ({
          paragraphIndex: d.paragraphIndex,
          targetSpan: d.targetSpan,
          originalText: d.originalText,
          suggestedText: d.suggestedText,
          reason: [d.reason, ...d.findings].filter(Boolean).join('\n'),
          action: d.commentOnly ? 'comment-only' : mode,
        })),
      })
      const appliedIds = new Set(items.map(d => d.id))
      setDrafts(prev => prev.filter(d => !appliedIds.has(d.id)))
      setOptimizedPath(res.outputPath)
      setActivePath(res.outputPath)
      setReport(res.inspectAfter)
      setCacheBust(c => c + 1)
      setToast(
        `已写入 ${res.contentEditsApplied} 处修订、${res.commentsAdded} 条批注`
        + (res.formatFixesApplied > 0 ? `，并修复 ${res.formatFixesApplied} 项格式` : ''),
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setApplyingDrafts(false)
    }
  }

  const handleMouseUp = (): void => {
    window.setTimeout(() => {
      const sel = window.getSelection()
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) return
      const text = sel.toString().trim()
      if (text.length < 2) return
      const range = sel.getRangeAt(0)
      const rect = range.getBoundingClientRect()
      if (rect.width === 0 && rect.height === 0) return

      const containerText = range.startContainer.textContent ?? ''
      const idxInNode = containerText.indexOf(text)
      const contextBefore = idxInNode > 0 ? containerText.slice(Math.max(0, idxInNode - 24), idxInNode) : undefined
      const contextAfter = idxInNode >= 0
        ? containerText.slice(idxInNode + text.length, idxInNode + text.length + 24)
        : undefined

      setSelection({
        selectedText: text,
        contextBefore,
        contextAfter,
        rect: {
          top: rect.top,
          left: rect.left,
          bottom: rect.bottom,
          width: rect.width,
        },
      })
    }, 10)
  }

  const score = report?.score ?? 0
  const scoreClass = score >= 85 ? 'dp-badge-good' : score >= 60 ? 'dp-badge-warn' : 'dp-badge-err'
  const trackedCount = (report?.paragraphs ?? []).filter(p => p.hasTrackedChanges).length
  const totalMarginCount = drafts.length + (report?.comments.length ?? 0)
  const diagCount = report?.diagnostics.length ?? 0

  const sortedDrafts = useMemo(
    () => [...drafts].sort((a, b) => a.paragraphIndex - b.paragraphIndex),
    [drafts],
  )

  const sortedComments = useMemo(
    () => [...(report?.comments ?? [])].sort((a, b) => (a.paragraphIndex ?? 999999) - (b.paragraphIndex ?? 999999)),
    [report?.comments],
  )

  const sortedDiagnostics = useMemo(
    () => [...(report?.diagnostics ?? [])].sort((a, b) => (a.paragraphIndex ?? -1) - (b.paragraphIndex ?? -1)),
    [report?.diagnostics],
  )

  const marginAnchors = useMemo<MarginAnchor[]>(() => {
    if (viewMode === 'word') {
      const items: MarginAnchor[] = []
      for (const d of sortedDrafts) {
        items.push({ key: `draft:${d.id}`, paragraphIndex: d.paragraphIndex })
      }
      for (const c of sortedComments) {
        if (c.paragraphIndex !== undefined) {
          items.push({ key: `comment:${c.id}`, paragraphIndex: c.paragraphIndex })
        }
      }
      items.sort((a, b) => a.paragraphIndex - b.paragraphIndex)
      return items
    }
    if (viewMode === 'annotate') {
      return sortedDiagnostics
        .filter((d): d is DiagnosticItem & { paragraphIndex: number } => d.paragraphIndex !== undefined)
        .map(d => ({ key: `diag:${d.id}`, paragraphIndex: d.paragraphIndex }))
    }
    return []
  }, [viewMode, sortedDrafts, sortedComments, sortedDiagnostics])

  const registerCardRef = useCallback((key: string, el: HTMLDivElement | null) => {
    if (el) cardDomMapRef.current.set(key, el)
    else cardDomMapRef.current.delete(key)
  }, [])

  const syncMarginToLeftViewport = useCallback((forceScroll = false) => {
    if (!syncMargin && !forceScroll) return
    if (!forceScroll && manualMarginModeRef.current) return
    if (!forceScroll && Date.now() < suppressLeftSyncUntilRef.current) return
    const mainScroll = mainScrollRef.current
    const marginScroll = marginScrollRef.current
    if (!mainScroll || !marginScroll || marginAnchors.length === 0) return
    const paraMap = paraDomMapRef.current
    if (paraMap.size === 0) return

    const cRect = mainScroll.getBoundingClientRect()
    const anchorY = cRect.top + Math.min(140, Math.max(48, cRect.height * 0.24))

    let anchorParaIdx: number | null = null
    let bestAnchorDist = Infinity
    let firstVisible: number | null = null
    let lastVisible: number | null = null

    for (const [idx, el] of paraMap.entries()) {
      const r = el.getBoundingClientRect()
      if (r.height === 0 && r.width === 0) continue
      const isVisible = r.bottom > cRect.top + 4 && r.top < cRect.bottom - 4
      if (isVisible) {
        if (firstVisible === null || idx < firstVisible) firstVisible = idx
        if (lastVisible === null || idx > lastVisible) lastVisible = idx
      }
      if (r.top <= anchorY && r.bottom >= anchorY) {
        anchorParaIdx = idx
        bestAnchorDist = 0
      } else if (bestAnchorDist > 0) {
        const dist = Math.min(Math.abs(r.top - anchorY), Math.abs(r.bottom - anchorY))
        if (dist < bestAnchorDist) {
          bestAnchorDist = dist
          anchorParaIdx = idx
        }
      }
    }

    if (anchorParaIdx === null) return

    // Pick card matching a visible paragraph closest to the upper reading anchor; fallback to nearest card overall
    let best: MarginAnchor | null = null
    let bestDist = Infinity
    if (firstVisible !== null && lastVisible !== null) {
      for (const a of marginAnchors) {
        if (a.paragraphIndex >= firstVisible && a.paragraphIndex <= lastVisible) {
          const d = Math.abs(a.paragraphIndex - anchorParaIdx)
          if (d < bestDist || (d === bestDist && best && a.paragraphIndex >= anchorParaIdx && best.paragraphIndex < anchorParaIdx)) {
            bestDist = d
            best = a
          }
        }
      }
    }
    if (!best) {
      for (const a of marginAnchors) {
        const d = Math.abs(a.paragraphIndex - anchorParaIdx)
        if (d < bestDist) {
          bestDist = d
          best = a
        }
      }
    }
    if (!best) return

    if (best.key !== activeCardKeyRef.current || forceScroll) {
      setActiveCardKey(best.key)
      setActiveParaIndex(best.paragraphIndex)
      const cardEl = cardDomMapRef.current.get(best.key)
      if (cardEl) {
        scrollElementInContainer(marginScroll, cardEl, 0.06, 10, 24)
      }
    }
  }, [syncMargin, marginAnchors])

  const handleMainScroll = useCallback(() => {
    if (scrollSpyRafRef.current !== null) return
    scrollSpyRafRef.current = window.requestAnimationFrame(() => {
      scrollSpyRafRef.current = null
      syncMarginToLeftViewport(false)
    })
  }, [syncMarginToLeftViewport])

  useEffect(() => {
    return () => {
      if (scrollSpyRafRef.current !== null) {
        window.cancelAnimationFrame(scrollSpyRafRef.current)
      }
    }
  }, [])

  // Decorate linked paragraphs and active paragraph highlight in rendered Word DOM
  useEffect(() => {
    const host = singleHostRef.current
    if (!host || (viewMode !== 'word' && viewMode !== 'annotate')) return
    const linkedSet = new Set(marginAnchors.map(a => a.paragraphIndex))
    const tagged = host.querySelectorAll<HTMLElement>('[data-dp-para-index]')
    for (const el of Array.from(tagged)) {
      const idx = Number(el.dataset.dpParaIndex)
      el.classList.toggle('dp-linked-para', linkedSet.has(idx))
      el.classList.toggle('dp-linked-para-active', activeParaIndex === idx && linkedSet.has(idx))
    }
  }, [renderTick, viewMode, marginAnchors, activeParaIndex])

  // Initial alignment right after docx renders or drafts arrive
  useEffect(() => {
    if ((viewMode !== 'word' && viewMode !== 'annotate') || !syncMargin) return
    if (marginAnchors.length === 0) return
    const timer = window.setTimeout(() => {
      syncMarginToLeftViewport(false)
    }, 60)
    return () => window.clearTimeout(timer)
  }, [renderTick, viewMode, syncMargin, marginAnchors, syncMarginToLeftViewport])

  const handleCardClick = useCallback((cardKey: string, paragraphIndex?: number, fallbackExcerpt?: string) => {
    setActiveCardKey(cardKey)
    if (paragraphIndex !== undefined) setActiveParaIndex(paragraphIndex)
    suppressLeftSyncUntilRef.current = Date.now() + 700
    const pEl = paragraphIndex !== undefined ? paraDomMapRef.current.get(paragraphIndex) : undefined
    if (pEl && mainScrollRef.current) {
      scrollElementInContainer(mainScrollRef.current, pEl, 0.24, 24, 140)
      flashElement(pEl)
      return
    }
    scrollHighlightParagraphInDocx(
      singleHostRef.current ?? rightRevHostRef.current,
      fallbackExcerpt,
      mainScrollRef.current,
    )
  }, [])

  const handleLeftWordClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const sel = window.getSelection()
    if (sel && !sel.isCollapsed && sel.toString().trim().length >= 2) return
    const target = e.target as HTMLElement | null
    const pEl = target?.closest<HTMLElement>('[data-dp-para-index]')
    if (!pEl) return
    const paraIdx = Number(pEl.dataset.dpParaIndex)
    if (!Number.isFinite(paraIdx)) return
    const match = marginAnchors.find(a => a.paragraphIndex === paraIdx)
    if (!match) return
    manualMarginModeRef.current = false
    setActiveParaIndex(paraIdx)
    setActiveCardKey(match.key)
    const cardEl = cardDomMapRef.current.get(match.key)
    if (cardEl && marginScrollRef.current) {
      scrollElementInContainer(marginScrollRef.current, cardEl, 0.08, 10, 28)
      flashElement(cardEl)
    }
  }, [marginAnchors])

  const toggleDiffExpand = (id: string): void => {
    setExpandedDiffIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const diffableDraftIds = useMemo(
    () => sortedDrafts.filter(d => !d.commentOnly).map(d => d.id),
    [sortedDrafts],
  )
  const allDiffsExpanded =
    diffableDraftIds.length > 0 && diffableDraftIds.every(id => expandedDiffIds.has(id))

  const toggleExpandAllDiffs = (): void => {
    if (allDiffsExpanded) {
      setExpandedDiffIds(new Set())
    } else {
      setExpandedDiffIds(new Set(diffableDraftIds))
    }
  }

  const renderReviewMargin = (): React.ReactElement => (
    <aside className="dp-rev-margin-pane">
      <div className="dp-rev-margin-head">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
          <strong style={{ fontSize: 13 }}>审阅窗格</strong>
          <div className="dp-row" style={{ gap: 4 }}>
            <button
              type="button"
              className={`dp-sync-pill ${syncMargin ? 'active' : ''}`}
              title="滚动左侧正文时自动对齐并高亮对应修订卡片"
              onClick={() => {
                const next = !syncMargin
                setSyncMargin(next)
                if (next) {
                  manualMarginModeRef.current = false
                  window.setTimeout(() => syncMarginToLeftViewport(true), 0)
                }
              }}
            >
              {syncMargin ? '🔗 跟随原文' : '跟随已暂停'}
            </button>
            {diffableDraftIds.length > 0 && (
              <button
                type="button"
                className="dp-btn dp-btn-xs"
                onClick={toggleExpandAllDiffs}
                title="切换所有卡片的文字对比展开/精简状态"
              >
                {allDiffsExpanded ? '精简' : '展开对比'}
              </button>
            )}
          </div>
        </div>
        <div style={{ fontSize: 11, color: '#475569' }}>
          待采纳 {sortedDrafts.length} · 批注 {sortedComments.length} · 已存修订 {trackedCount}
          {activeParaIndex !== null && (
            <span style={{ color: '#2563eb', fontWeight: 500 }}> · 当前第 {activeParaIndex + 1} 段</span>
          )}
        </div>
      </div>

      <div
        ref={marginScrollRef}
        className="dp-rev-margin-scroll"
        onWheel={() => { manualMarginModeRef.current = true }}
        onPointerDown={() => { manualMarginModeRef.current = true }}
        onTouchStart={() => { manualMarginModeRef.current = true }}
      >
        {sortedDrafts.length === 0 && sortedComments.length === 0 && (
          <div className="dp-margin-card" style={{ borderLeftColor: '#94a3b8', color: '#475569' }}>
            暂无拟修订意见或批注。你可以：
            <ul style={{ margin: '6px 0 0 16px', padding: 0, lineHeight: 1.6 }}>
              <li>在左侧 Word 正文中<strong>拖选任意字句</strong>，触发 AI 润色 / 核实 / 校稿；</li>
              <li>点击顶栏 <strong>✨ AI 全篇拟修订</strong> 对全文所有段落生成修订意见。</li>
            </ul>
          </div>
        )}

        {sortedDrafts.map(d => {
          const cardKey = `draft:${d.id}`
          const isActive = activeCardKey === cardKey
          const isExpanded = expandedDiffIds.has(d.id)
          return (
            <div
              key={d.id}
              ref={el => registerCardRef(cardKey, el)}
              className={`dp-margin-card ${isActive ? 'is-active' : ''}`}
              style={{ cursor: 'pointer' }}
              onClick={() => handleCardClick(cardKey, d.paragraphIndex, d.targetSpan ?? d.originalText)}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                <strong style={{ color: '#1d4ed8' }}>拟修订 · 第 {d.paragraphIndex + 1} 段</strong>
                <div className="dp-row" style={{ gap: 4 }}>
                  {!d.commentOnly && (
                    <button
                      type="button"
                      className="dp-btn dp-btn-xs"
                      onClick={e => {
                        e.stopPropagation()
                        toggleDiffExpand(d.id)
                      }}
                    >
                      {isExpanded ? '收起对比 ▴' : '对比 ▾'}
                    </button>
                  )}
                  <span className="dp-badge">{d.commentOnly ? '核实批注' : '待采纳'}</span>
                </div>
              </div>

              <div style={{ fontSize: 12, color: '#334155', marginBottom: 5, lineHeight: 1.48 }}>{d.reason}</div>

              {d.findings.length > 0 && (
                <ul style={{ margin: '0 0 5px 15px', padding: 0, fontSize: 11, color: '#9a3412', lineHeight: 1.45 }}>
                  {d.findings.map((f, idx) => <li key={idx}>{f}</li>)}
                </ul>
              )}

              {!d.commentOnly && isExpanded && (
                <div className="dp-diff-box" style={{ fontSize: 11.5, marginBottom: 6, padding: '6px 8px' }}>
                  {diffChars(d.targetSpan ?? d.originalText, d.suggestedText).map((pt, i) => (
                    <span key={i} className={pt.removed ? 'dp-diff-del' : pt.added ? 'dp-diff-ins' : undefined}>
                      {pt.value}
                    </span>
                  ))}
                </div>
              )}

              <div className="dp-row" onClick={e => e.stopPropagation()}>
                <button
                  className="dp-btn dp-btn-xs dp-btn-primary"
                  disabled={applyingDrafts}
                  onClick={() => void applyDraftList([d], d.commentOnly ? 'comment-only' : 'track-changes')}
                >
                  ✓ 写入修订+批注
                </button>
                <button
                  className="dp-btn dp-btn-xs"
                  disabled={applyingDrafts}
                  onClick={() => void applyDraftList([d], 'comment-only')}
                >
                  仅批注
                </button>
                <button
                  className="dp-btn dp-btn-xs"
                  disabled={applyingDrafts}
                  onClick={() => setDrafts(prev => prev.filter(x => x.id !== d.id))}
                >
                  忽略
                </button>
              </div>
            </div>
          )
        })}

        {sortedComments.map(c => {
          const cardKey = `comment:${c.id}`
          const isActive = activeCardKey === cardKey
          const para = c.paragraphIndex !== undefined ? report?.paragraphs[c.paragraphIndex] : undefined
          return (
            <div
              key={c.id}
              ref={el => registerCardRef(cardKey, el)}
              className={`dp-margin-card saved-comment ${isActive ? 'is-active' : ''}`}
              style={{ cursor: 'pointer' }}
              onClick={() => handleCardClick(cardKey, c.paragraphIndex, para?.text)}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <strong>💬 {c.author}</strong>
                {c.paragraphIndex !== undefined && (
                  <span style={{ fontSize: 11, color: '#92400e' }}>第 {c.paragraphIndex + 1} 段</span>
                )}
              </div>
              <div style={{ fontSize: 12, color: '#78350f', whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>{c.text}</div>
            </div>
          )
        })}
      </div>
    </aside>
  )

  const renderDiagnosticsMargin = (): React.ReactElement => (
    <aside className="dp-rev-margin-pane">
      <div className="dp-rev-margin-head">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
          <strong style={{ fontSize: 13 }}>规范体检标注栏</strong>
          <div className="dp-row" style={{ gap: 4 }}>
            <button
              type="button"
              className={`dp-sync-pill ${syncMargin ? 'active' : ''}`}
              onClick={() => {
                const next = !syncMargin
                setSyncMargin(next)
                if (next) {
                  manualMarginModeRef.current = false
                  window.setTimeout(() => syncMarginToLeftViewport(true), 0)
                }
              }}
            >
              {syncMargin ? '🔗 跟随原文' : '跟随已暂停'}
            </button>
            <span className={`dp-badge ${scoreClass}`}>{score}/100</span>
          </div>
        </div>
        <div style={{ fontSize: 11, color: '#475569' }}>
          模板：{report?.templateName} · 错误 {report?.summary.errorCount ?? 0} · 警告 {report?.summary.warningCount ?? 0}
        </div>
        <div className="dp-row">
          <button
            className="dp-btn dp-btn-xs dp-btn-primary"
            disabled={applyingDrafts || !report}
            onClick={() => void handleOneClickFormatFix()}
          >
            {applyingDrafts ? '修复中…' : '一键按模板修复格式'}
          </button>
          <button className="dp-btn dp-btn-xs" onClick={() => openWorkbench('settings')}>调整模板</button>
        </div>
      </div>

      <div
        ref={marginScrollRef}
        className="dp-rev-margin-scroll"
        onWheel={() => { manualMarginModeRef.current = true }}
        onPointerDown={() => { manualMarginModeRef.current = true }}
        onTouchStart={() => { manualMarginModeRef.current = true }}
      >
        {diagCount === 0 ? (
          <div className="dp-margin-card" style={{ borderLeftColor: '#16a34a', color: '#15803d' }}>
            ✓ 当前文档完全符合「{report?.templateName}」格式规范！
          </div>
        ) : (
          sortedDiagnostics.map((d: DiagnosticItem) => {
            const cardKey = `diag:${d.id}`
            const isActive = activeCardKey === cardKey
            return (
              <div
                key={d.id}
                ref={el => registerCardRef(cardKey, el)}
                className={`dp-margin-card ${isActive ? 'is-active' : ''}`}
                style={{
                  borderLeftColor: d.severity === 'error' ? '#dc2626' : d.severity === 'warning' ? '#d97706' : '#64748b',
                  cursor: d.paragraphIndex !== undefined || d.excerpt ? 'pointer' : 'default',
                }}
                onClick={() => handleCardClick(cardKey, d.paragraphIndex, d.excerpt)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <strong>{d.title}</strong>
                  {d.paragraphIndex !== undefined && (
                    <span style={{ fontSize: 11, color: '#64748b', whiteSpace: 'nowrap' }}>第 {d.paragraphIndex + 1} 段</span>
                  )}
                </div>
                <div style={{ fontSize: 12, color: '#334155', lineHeight: 1.5 }}>{d.message}</div>
                {(d.paragraphIndex !== undefined || d.excerpt) && (
                  <div style={{ fontSize: 11, color: '#2563eb', marginTop: 4 }}>↗ 点击定位到左侧原版 Word 段落</div>
                )}
              </div>
            )
          })
        )}
      </div>
    </aside>
  )

  const activeZoom = viewMode === 'side-by-side' ? dualZoom : zoom
  const setActiveZoom = (delta: number): void => {
    if (viewMode === 'side-by-side') setDualZoom(z => Math.max(40, Math.min(130, z + delta)))
    else setZoom(z => Math.max(55, Math.min(150, z + delta)))
  }

  return (
    <div className="dp-root" onMouseDown={() => setSelection(null)}>
      {/* Top Action Toolbar */}
      <div className="dp-toolbar">
        <div className="dp-row">
          <div className="dp-seg">
            <button className={viewMode === 'word' ? 'active' : ''} onClick={() => setViewMode('word')}>
              Word 原版预览
            </button>
            <button className={viewMode === 'side-by-side' ? 'active' : ''} onClick={() => setViewMode('side-by-side')}>
              左右原文对照{trackedCount + drafts.length > 0 ? ` (${trackedCount + drafts.length})` : ''}
            </button>
            <button className={viewMode === 'annotate' ? 'active' : ''} onClick={() => setViewMode('annotate')}>
              规范标注{diagCount > 0 ? ` (${diagCount})` : ''}
            </button>
          </div>

          {viewMode !== 'side-by-side' && (
            <label className="dp-btn" style={{ cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={showChanges}
                onChange={e => setShowChanges(e.target.checked)}
              />
              <span>显示修订标记</span>
            </label>
          )}

          {viewMode === 'word' && (
            <button
              className={`dp-btn ${showMargin ? 'dp-btn-primary' : ''}`}
              onClick={() => setShowMargin(v => !v)}
            >
              审阅窗格{totalMarginCount > 0 ? ` (${totalMarginCount})` : ''}
            </button>
          )}

          <div className="dp-row">
            <button className="dp-btn" onClick={() => setActiveZoom(-10)}>−</button>
            <span style={{ fontSize: 12, minWidth: 38, textAlign: 'center' }}>{activeZoom}%</span>
            <button className="dp-btn" onClick={() => setActiveZoom(10)}>+</button>
          </div>

          {report && (
            <>
              <span className="dp-badge">模板：{report.templateName}</span>
              <span className={`dp-badge ${scoreClass}`}>评分 {report.score}/100</span>
            </>
          )}
        </div>

        <div className="dp-row">
          {optimizedPath && (
            <div className="dp-seg">
              <button
                className={activePath === path ? 'active' : ''}
                onClick={() => { setActivePath(path); setCacheBust(c => c + 1) }}
              >
                原文件
              </button>
              <button
                className={activePath === optimizedPath ? 'active' : ''}
                onClick={() => { setActivePath(optimizedPath); setCacheBust(c => c + 1) }}
              >
                优化副本
              </button>
            </div>
          )}
          <button
            className="dp-btn dp-btn-primary"
            disabled={aiBusy || !report}
            onClick={() => void handleRunFullAiDrafts('polish')}
          >
            {aiBusy ? '全篇 AI 分析中…' : '✨ AI 全篇拟修订'}
          </button>
          <button className="dp-btn" onClick={() => openWorkbench('inspect')}>规范体检</button>
          <button className="dp-btn" onClick={() => openWorkbench('settings')}>格式设置</button>
          <button className="dp-btn" onClick={() => setCacheBust(c => c + 1)}>刷新</button>
        </div>
      </div>

      {/* Guidance & Batch Action Banner */}
      <div className="dp-status-banner" style={{ background: 'rgba(37,99,235,0.06)' }}>
        <span>
          💡 <strong>全视图 100% Word 原版渲染</strong>：划选任意字句弹出可拖动/可滚动 AI 审校浮窗；「左右原文对照」为双 Word 原版同步滚动对比。
        </span>
        <div className="dp-row">
          {drafts.length > 0 && (
            <>
              <button
                className="dp-btn dp-btn-primary"
                disabled={applyingDrafts}
                onClick={() => void applyDraftList(drafts, 'track-changes', false)}
              >
                {applyingDrafts ? '写入中…' : `全部写入修订+批注 (${drafts.length})`}
              </button>
              <button
                className="dp-btn"
                disabled={applyingDrafts}
                onClick={() => void applyDraftList(drafts, 'track-changes', true)}
              >
                同时规范格式并写入
              </button>
            </>
          )}
          {toast && <span style={{ color: '#15803d', fontWeight: 500 }}>✓ {toast}</span>}
        </div>
      </div>

      {/* Main Content Area */}
      {viewMode === 'side-by-side' ? (
        <div style={{ flex: 1, minHeight: 0, padding: 12, display: 'flex', flexDirection: 'column' }} onMouseUp={handleMouseUp}>
          {error && (
            <div className="dp-card" style={{ borderColor: '#dc2626', color: '#dc2626', flexShrink: 0 }}>
              {error}
            </div>
          )}
          <div className="dp-dual-word">
            <div className="dp-dual-pane">
              <div className="dp-dual-head">
                <span>原版 Word（修改前原文）</span>
                <span style={{ fontSize: 11, fontWeight: 400, color: '#64748b' }}>同步滚动</span>
              </div>
              <div
                ref={leftScrollRef}
                className="dp-dual-scroll dp-preview-canvas"
                onScroll={() => handleSyncedScroll('left')}
              >
                <div
                  ref={leftOrigHostRef}
                  style={{
                    transform: `scale(${dualZoom / 100})`,
                    transformOrigin: 'top center',
                    transition: 'transform 120ms ease',
                  }}
                />
              </div>
            </div>
            <div className="dp-dual-pane">
              <div className="dp-dual-head">
                <span>拟修订 Word（修订标记：红删 / 蓝增）</span>
                <span style={{ fontSize: 11, fontWeight: 400, color: '#2563eb' }}>
                  {drafts.length > 0 ? `含 ${drafts.length} 条待采纳拟修订` : trackedCount > 0 ? `含 ${trackedCount} 处修订` : '同步滚动'}
                </span>
              </div>
              <div
                ref={rightScrollRef}
                className="dp-dual-scroll dp-preview-canvas"
                onScroll={() => handleSyncedScroll('right')}
              >
                <div
                  ref={rightRevHostRef}
                  style={{
                    transform: `scale(${dualZoom / 100})`,
                    transformOrigin: 'top center',
                    transition: 'transform 120ms ease',
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="dp-rev-workspace">
          <div
            ref={mainScrollRef}
            className="dp-rev-main-scroll"
            onScroll={handleMainScroll}
            onWheel={() => { manualMarginModeRef.current = false }}
            onPointerDown={() => { manualMarginModeRef.current = false }}
            onTouchStart={() => { manualMarginModeRef.current = false }}
            onMouseUp={handleMouseUp}
          >
            {error && (
              <div className="dp-card" style={{ borderColor: '#dc2626', color: '#dc2626' }}>
                {error}
              </div>
            )}

            {loading && !report && (
              <div style={{ padding: 24, textAlign: 'center', opacity: 0.7 }}>正在解析并渲染 Word 原版文档…</div>
            )}

            <div className="dp-preview-canvas">
              <div className="dp-docx-stage">
                <div
                  ref={singleHostRef}
                  onClick={handleLeftWordClick}
                  style={{
                    transform: `scale(${zoom / 100})`,
                    transformOrigin: 'top center',
                    transition: 'transform 120ms ease',
                  }}
                />
              </div>
            </div>
          </div>

          {viewMode === 'word' && showMargin && report && renderReviewMargin()}
          {viewMode === 'annotate' && report && renderDiagnosticsMargin()}
        </div>
      )}

      {selection && report && (
        <SelectionPopover
          api={api}
          sessionId={scope.sessionId}
          cwd={scope.cwd}
          activePath={activePath}
          templateId={report.templateId}
          selection={selection}
          onClose={() => setSelection(null)}
          onStageDraft={(draft) => {
            setDrafts(prev => [...prev, draft])
            manualMarginModeRef.current = false
            setShowChanges(true)
            setShowMargin(true)
            setToast(`已将第 ${draft.paragraphIndex + 1} 段的拟修订意见直接叠加到 Word 原版修订预览中`)
          }}
          onApplied={(outPath, msg) => {
            setOptimizedPath(outPath)
            setActivePath(outPath)
            setToast(msg)
            setCacheBust(c => c + 1)
          }}
        />
      )}
    </div>
  )
}
