import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { diffChars } from 'diff'
import type { OptimizeMode, SelectionAiResponse } from '@docx-polisher/core'
import type { DocxPolisherApiClient } from './api-client.ts'

export interface TextSelectionInfo {
  selectedText: string
  paragraphIndex?: number
  contextBefore?: string
  contextAfter?: string
  rect: { top: number; left: number; bottom: number; width: number }
}

export interface StagedRevisionDraft {
  id: string
  paragraphIndex: number
  targetSpan?: string
  originalText: string
  suggestedText: string
  mode: OptimizeMode
  reason: string
  findings: string[]
  commentOnly?: boolean
}

interface SelectionPopoverProps {
  api: DocxPolisherApiClient
  sessionId: string
  cwd?: string
  activePath: string
  templateId: string
  selection: TextSelectionInfo
  onClose: () => void
  onStageDraft: (draft: StagedRevisionDraft) => void
  onApplied: (outputPath: string, message: string) => void
}

const MODE_LABELS: Record<OptimizeMode, string> = {
  polish: 'AI 润色',
  rewrite: '深度重写',
  expand: '丰富扩写',
  verify: '核实查验',
  proofread: '错别字校稿',
  typo: '错字语法核查',
  custom: '自定义优化',
}

function clampCardPos(left: number, top: number, cardW = 460, cardH = 440): { left: number; top: number } {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1200
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800
  const maxLeft = Math.max(12, vw - Math.min(cardW, vw - 24) - 12)
  const maxTop = Math.max(12, vh - Math.min(cardH, vh - 32) - 16)
  return {
    left: Math.max(12, Math.min(left, maxLeft)),
    top: Math.max(12, Math.min(top, maxTop)),
  }
}

export function SelectionPopover(props: SelectionPopoverProps): React.ReactElement {
  const { api, sessionId, cwd, activePath, templateId, selection, onClose, onStageDraft, onApplied } = props
  const [customInput, setCustomInput] = useState('')
  const [loadingMode, setLoadingMode] = useState<OptimizeMode | null>(null)
  const [result, setResult] = useState<SelectionAiResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [applying, setApplying] = useState(false)

  // Draggable card position initialized cleanly inside viewport bounds
  const [cardPos, setCardPos] = useState<{ left: number; top: number }>(() => {
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800
    const preferBelow = selection.rect.bottom + 12
    const estimatedHeight = 420
    const initialTop = preferBelow + estimatedHeight > vh - 16
      ? Math.max(16, selection.rect.top - estimatedHeight - 12)
      : preferBelow
    return clampCardPos(selection.rect.left, initialTop, 460, estimatedHeight)
  })

  const cardRef = useRef<HTMLDivElement | null>(null)
  const dragStateRef = useRef<{
    startX: number
    startY: number
    originLeft: number
    originTop: number
  } | null>(null)

  useEffect(() => {
    const onMove = (e: MouseEvent): void => {
      const drag = dragStateRef.current
      if (!drag) return
      const rect = cardRef.current?.getBoundingClientRect()
      const w = rect?.width ?? 460
      const h = rect?.height ?? 420
      const next = clampCardPos(
        drag.originLeft + (e.clientX - drag.startX),
        drag.originTop + (e.clientY - drag.startY),
        w,
        h,
      )
      setCardPos(next)
    }
    const onUp = (): void => {
      dragStateRef.current = null
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
  }, [])

  // Re-clamp card into viewport whenever result renders and changes card height
  useEffect(() => {
    if (!cardRef.current) return
    const rect = cardRef.current.getBoundingClientRect()
    setCardPos(prev => clampCardPos(prev.left, prev.top, rect.width, rect.height))
  }, [result, error, loadingMode])

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1200
  const barLeft = Math.max(12, Math.min(selection.rect.left, vw - 620))
  const barTop = Math.max(10, selection.rect.top > 56 ? selection.rect.top - 46 : selection.rect.bottom + 8)

  const handleHeaderMouseDown = (e: React.MouseEvent): void => {
    // Allow clicking the close button without starting a drag
    if ((e.target as HTMLElement).closest('button')) return
    e.preventDefault()
    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      originLeft: cardPos.left,
      originTop: cardPos.top,
    }
  }

  const runAi = async (mode: OptimizeMode): Promise<void> => {
    setLoadingMode(mode)
    setError(null)
    try {
      const res = await api.optimizeSelection({
        sessionId,
        cwd,
        path: activePath,
        templateId,
        mode,
        selectedText: selection.selectedText,
        paragraphIndex: selection.paragraphIndex,
        contextBefore: selection.contextBefore,
        contextAfter: selection.contextAfter,
        customInstruction:
          mode === 'custom' || mode === 'rewrite' || mode === 'expand'
            ? customInput.trim() || undefined
            : undefined,
      })
      setResult(res)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoadingMode(null)
    }
  }

  const handleStageToCompare = (): void => {
    if (!result) return
    onStageDraft({
      id: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      paragraphIndex: result.paragraphIndex,
      targetSpan: result.matchedSpan,
      originalText: result.originalParagraph,
      suggestedText: result.suggestedText,
      mode: result.mode,
      reason: `[${MODE_LABELS[result.mode]}] ${result.reason}`,
      findings: result.findings,
      commentOnly: result.mode === 'verify' && result.suggestedText === result.matchedSpan,
    })
    onClose()
  }

  const handleWriteBack = async (action: 'track-changes' | 'comment-only' | 'replace'): Promise<void> => {
    if (!result) return
    setApplying(true)
    setError(null)
    try {
      const commentBody = [
        `[${MODE_LABELS[result.mode]}] ${result.reason}`,
        ...(result.findings.length > 0 ? result.findings.map((f, i) => `${i + 1}. ${f}`) : []),
      ].join('\n')

      const res = await api.applyChanges({
        sessionId,
        cwd,
        sourcePath: activePath,
        templateId,
        applyFormatFixes: false,
        outputMode: action === 'replace' ? 'clean' : 'track-changes',
        suggestions: [
          {
            paragraphIndex: result.paragraphIndex,
            targetSpan: result.matchedSpan,
            originalText: result.originalParagraph,
            suggestedText: result.suggestedText,
            reason: commentBody,
            action,
          },
        ],
      })
      const actionLabel = action === 'track-changes'
        ? '已写入 Word 修订与批注'
        : action === 'comment-only'
          ? '已添加 Word 批注'
          : '已替换选区内容'
      onApplied(res.outputPath, `${actionLabel}（第 ${result.paragraphIndex + 1} 段）`)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setApplying(false)
    }
  }

  const handleCopy = async (): Promise<void> => {
    if (!result) return
    try {
      await navigator.clipboard.writeText(result.suggestedText)
    } catch {
      // ignore clipboard restrictions
    }
  }

  const content = (
    <div
      onMouseDown={e => e.stopPropagation()}
      onMouseUp={e => e.stopPropagation()}
      onClick={e => e.stopPropagation()}
    >
      {/* Floating quick action pill bar */}
      <div className="dp-popover-bar" style={{ top: `${barTop}px`, left: `${barLeft}px` }}>
        <button
          className={`dp-btn ${loadingMode === 'polish' || result?.mode === 'polish' ? 'dp-btn-primary' : ''}`}
          disabled={loadingMode !== null}
          onClick={() => void runAi('polish')}
        >
          {loadingMode === 'polish' ? '润色中…' : '✨ 润色'}
        </button>
        <button
          className={`dp-btn ${loadingMode === 'rewrite' || result?.mode === 'rewrite' ? 'dp-btn-primary' : ''}`}
          disabled={loadingMode !== null}
          onClick={() => void runAi('rewrite')}
        >
          {loadingMode === 'rewrite' ? '重写中…' : '🔄 重写'}
        </button>
        <button
          className={`dp-btn ${loadingMode === 'expand' || result?.mode === 'expand' ? 'dp-btn-primary' : ''}`}
          disabled={loadingMode !== null}
          onClick={() => void runAi('expand')}
        >
          {loadingMode === 'expand' ? '扩写中…' : '➕ 扩写'}
        </button>
        <button
          className={`dp-btn ${loadingMode === 'verify' || result?.mode === 'verify' ? 'dp-btn-primary' : ''}`}
          disabled={loadingMode !== null}
          onClick={() => void runAi('verify')}
        >
          {loadingMode === 'verify' ? '核实中…' : '🔍 核实'}
        </button>
        <button
          className={`dp-btn ${loadingMode === 'proofread' || result?.mode === 'proofread' ? 'dp-btn-primary' : ''}`}
          disabled={loadingMode !== null}
          onClick={() => void runAi('proofread')}
        >
          {loadingMode === 'proofread' ? '校稿中…' : '📝 校稿'}
        </button>
        <input
          className="dp-input"
          style={{ width: 150, padding: '3px 7px' }}
          placeholder="可选方向 / 自定义回车…"
          value={customInput}
          onChange={e => setCustomInput(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter' && customInput.trim()) {
              void runAi('custom')
            } else if (e.key === 'Escape') {
              onClose()
            }
          }}
        />
        <button className="dp-btn" title="关闭" onClick={onClose}>✕</button>
      </div>

      {/* Draggable, Scrollable Review Card with Sticky Footer */}
      {(result || error || loadingMode) && (
        <div
          ref={cardRef}
          className="dp-popover-card"
          style={{ top: `${cardPos.top}px`, left: `${cardPos.left}px` }}
        >
          {/* Draggable Header */}
          <div className="dp-popover-header" onMouseDown={handleHeaderMouseDown} title="按住拖动弹窗位置">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: 13 }}>
              <span style={{ opacity: 0.45, fontSize: 14, letterSpacing: -1 }}>⋮⋮</span>
              <span>
                {loadingMode
                  ? `正在执行 ${MODE_LABELS[loadingMode]}…`
                  : result
                    ? `${MODE_LABELS[result.mode]} · 第 ${result.paragraphIndex + 1} 段`
                    : '审校提示'}
              </span>
              <span style={{ fontSize: 11, fontWeight: 400, color: '#64748b' }}>（可拖动）</span>
            </div>
            <button className="dp-btn" style={{ padding: '2px 7px' }} onClick={onClose}>✕</button>
          </div>

          {/* Independently Scrollable Body */}
          <div className="dp-popover-body" onWheel={e => e.stopPropagation()}>
            {error && (
              <div style={{ color: '#b91c1c', background: '#fee2e2', padding: '8px 10px', borderRadius: 7, fontSize: 12 }}>
                {error}
              </div>
            )}

            {loadingMode && (
              <div style={{ fontSize: 12, color: '#475569', padding: '12px 4px', lineHeight: 1.6 }}>
                正在结合当前文档规范与上下文分析划选内容：「{selection.selectedText.slice(0, 64)}
                {selection.selectedText.length > 64 ? '…' : ''}」
              </div>
            )}

            {result && !loadingMode && (
              <>
                <div className="dp-diff-box">
                  {diffChars(result.matchedSpan, result.suggestedText).map((part, idx) => (
                    <span
                      key={idx}
                      className={part.removed ? 'dp-diff-del' : part.added ? 'dp-diff-ins' : undefined}
                    >
                      {part.value}
                    </span>
                  ))}
                </div>

                <div style={{ fontSize: 12, color: '#334155', background: '#f1f5f9', padding: '8px 10px', borderRadius: 7, lineHeight: 1.55 }}>
                  <strong>说明：</strong>{result.reason}
                </div>

                {result.findings.length > 0 && (
                  <div style={{ fontSize: 12, color: '#7c2d12', background: '#fff7ed', border: '1px solid #fed7aa', padding: '8px 10px', borderRadius: 7, lineHeight: 1.55 }}>
                    <strong>核查 / 校稿要点：</strong>
                    <ul style={{ margin: '4px 0 0 16px', padding: 0 }}>
                      {result.findings.map((f, i) => <li key={i}>{f}</li>)}
                    </ul>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Always-Visible Sticky Footer Actions */}
          {result && !loadingMode && (
            <div className="dp-popover-footer">
              <button
                className="dp-btn dp-btn-primary"
                disabled={applying}
                onClick={handleStageToCompare}
              >
                加入拟修订对比
              </button>
              <button
                className="dp-btn"
                disabled={applying}
                onClick={() => void handleWriteBack('track-changes')}
              >
                {applying ? '写入中…' : '立即写入修订+批注'}
              </button>
              <button
                className="dp-btn"
                disabled={applying}
                onClick={() => void handleWriteBack('comment-only')}
              >
                仅加批注
              </button>
              <button
                className="dp-btn"
                disabled={applying}
                onClick={() => void handleWriteBack('replace')}
              >
                直接替换
              </button>
              <button className="dp-btn" onClick={() => void handleCopy()}>
                复制
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content
}
