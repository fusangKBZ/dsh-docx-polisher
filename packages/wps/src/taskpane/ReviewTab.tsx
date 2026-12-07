import { useCallback, useEffect, useRef, useState } from 'react'
import {
  createOpenAiLlmInvoker,
  runDocumentAiOptimizeWithInvoker,
  type FormatTemplate,
  type OptimizeMode,
  type ParagraphSuggestion,
} from '@docx-polisher/core'
import type { WpsAddinSettings } from '../settings-store.ts'
import type { WpsDocumentBridge } from '../wps-types.ts'
import { DiffPreview } from './DiffPreview.tsx'

export function ReviewTab(props: {
  bridge: WpsDocumentBridge
  template: FormatTemplate
  settings: WpsAddinSettings
  triggerReview?: { seq: number; mode: OptimizeMode } | null
  onNotify: (kind: 'info' | 'success' | 'error', text: string) => void
  onNeedSettings: () => void
}) {
  const [mode, setMode] = useState<OptimizeMode>('polish')
  const [customInstruction, setCustomInstruction] = useState('')
  const [running, setRunning] = useState(false)
  const [progress, setProgress] = useState<{ done: number; total: number }>({ done: 0, total: 0 })
  const [suggestions, setSuggestions] = useState<ParagraphSuggestion[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [expandedDiffIds, setExpandedDiffIds] = useState<Record<string, boolean>>({})
  const [appliedIds, setAppliedIds] = useState<Record<string, string>>({})
  const [editedTexts, setEditedTexts] = useState<Record<string, string>>({})
  const abortRef = useRef<AbortController | null>(null)

  const runFullReview = useCallback(async (overrideMode?: OptimizeMode) => {
    const activeMode = overrideMode ?? mode
    if (!props.settings.baseUrl.trim() || !props.settings.model.trim()) {
      props.onNotify('error', '请先在「模型设置」中配置 API 地址与模型名称')
      props.onNeedSettings()
      return
    }

    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setRunning(true)
    setSuggestions([])
    setAppliedIds({})
    setProgress({ done: 0, total: 0 })

    try {
      const snapshot = props.bridge.readSnapshot(props.template)
      const invoker = createOpenAiLlmInvoker(props.settings)
      const res = await runDocumentAiOptimizeWithInvoker(invoker, {
        paragraphs: snapshot.paragraphs,
        template: props.template,
        mode: activeMode,
        customInstruction: activeMode === 'custom' ? customInstruction : undefined,
        concurrency: 3,
        signal: controller.signal,
        onProgress: (done, total) => setProgress({ done, total }),
      })
      setSuggestions(res.suggestions)
      setEditedTexts({})
      if (res.suggestions.length > 0) {
        const first = res.suggestions[0]!
        setActiveId(first.id)
        setExpandedDiffIds({ [first.id]: true })
      } else {
        setActiveId(null)
        setExpandedDiffIds({})
      }
      props.onNotify(
        'success',
        `全篇审阅完成：共分析 ${res.analyzedParagraphs} 段（${res.batchCount} 批），生成 ${res.suggestions.length} 条建议`,
      )
    } catch (err) {
      props.onNotify('error', err instanceof Error ? err.message : String(err))
    } finally {
      setRunning(false)
      abortRef.current = null
    }
  }, [customInstruction, mode, props])

  useEffect(() => {
    if (!props.triggerReview) return
    setMode(props.triggerReview.mode)
    void runFullReview(props.triggerReview.mode)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.triggerReview?.seq])

  const getSuggested = (sug: ParagraphSuggestion): string => editedTexts[sug.id] ?? sug.suggestedText

  const applySuggestion = (sug: ParagraphSuggestion, action: 'track-changes' | 'comment-only' | 'replace') => {
    try {
      const res = props.bridge.applyEdit({
        target: 'paragraph',
        paragraphIndex: sug.paragraphIndex,
        originalText: sug.originalText,
        suggestedText: getSuggested(sug),
        reason: sug.reason,
        action: sug.commentOnly && action === 'track-changes' ? 'comment-only' : action,
        authorName: props.settings.authorName,
      })
      if (res.applied) {
        setAppliedIds(prev => ({
          ...prev,
          [sug.id]: action === 'comment-only' || sug.commentOnly ? '已加批注' : '已写入修订',
        }))
        props.onNotify('success', `第 ${sug.paragraphIndex + 1} 段：${res.message}`)
      }
    } catch (err) {
      props.onNotify('error', err instanceof Error ? err.message : String(err))
    }
  }

  const applyAllPending = () => {
    const pending = suggestions.filter(s => !appliedIds[s.id])
    if (pending.length === 0) return
    let ok = 0
    for (const s of pending) {
      try {
        const res = props.bridge.applyEdit({
          target: 'paragraph',
          paragraphIndex: s.paragraphIndex,
          originalText: s.originalText,
          suggestedText: getSuggested(s),
          reason: s.reason,
          action: s.commentOnly ? 'comment-only' : 'track-changes',
          authorName: props.settings.authorName,
        })
        if (res.applied) {
          ok++
          setAppliedIds(prev => ({
            ...prev,
            [s.id]: s.commentOnly ? '已加批注' : '已写入修订',
          }))
        }
      } catch {
        // continue remaining
      }
    }
    props.onNotify('success', `批量写入完成：成功处理 ${ok}/${pending.length} 条建议`)
  }

  const toggleDiff = (id: string) => {
    setExpandedDiffIds(prev => ({ ...prev, [id]: !prev[id] }))
  }

  const dismissSuggestion = (id: string) => {
    setSuggestions(prev => prev.filter(s => s.id !== id))
  }

  const allExpanded = suggestions.length > 0 && suggestions.every(s => expandedDiffIds[s.id])
  const toggleExpandAll = () => {
    if (allExpanded) {
      setExpandedDiffIds({})
    } else {
      setExpandedDiffIds(Object.fromEntries(suggestions.map(s => [s.id, true])))
    }
  }

  const pct = progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0
  const pendingCount = suggestions.filter(s => !appliedIds[s.id]).length

  return (
    <>
      <div className="wps-card">
        <div className="wps-section-title">
          <span>全篇并发 AI 审阅（3 路分批，不截断长文档）</span>
        </div>
        <div className="wps-pill-group">
          {(
            [
              ['polish', '公文润色'],
              ['proofread', '全文校稿'],
              ['verify', '逻辑核实'],
              ['custom', '自定义'],
            ] as Array<[OptimizeMode, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`wps-pill ${mode === id ? 'active' : ''}`}
              onClick={() => setMode(id)}
            >
              {label}
            </button>
          ))}
        </div>
        {mode === 'custom' && (
          <input
            className="wps-input"
            value={customInstruction}
            onChange={e => setCustomInstruction(e.target.value)}
            placeholder="输入全篇自定义审阅要求"
          />
        )}
        <div className="wps-row">
          <button
            type="button"
            className="wps-btn primary"
            style={{ flex: 1 }}
            disabled={running}
            onClick={() => void runFullReview()}
          >
            {running
              ? `分析中 (${progress.done}/${progress.total || '?'} 批)...`
              : '开始全篇 AI 审阅'}
          </button>
          {running && (
            <button
              type="button"
              className="wps-btn danger"
              onClick={() => abortRef.current?.abort()}
            >
              停止
            </button>
          )}
        </div>
        {running && progress.total > 0 && (
          <div className="wps-progress-bar">
            <div className="wps-progress-fill" style={{ width: `${pct}%` }} />
          </div>
        )}
      </div>

      {suggestions.length > 0 && (
        <div className="wps-row between">
          <span className="wps-muted">
            共 {suggestions.length} 条建议 · 待处理 {pendingCount} 条
          </span>
          <div className="wps-row">
            <button type="button" className="wps-btn sm" onClick={toggleExpandAll}>
              {allExpanded ? '全部收起' : '全部并排预览'}
            </button>
            <button
              type="button"
              className="wps-btn success sm"
              disabled={pendingCount === 0}
              onClick={applyAllPending}
            >
              全部写入修订
            </button>
          </div>
        </div>
      )}

      {suggestions.length === 0 && !running && (
        <div className="wps-empty">
          点击「开始全篇 AI 审阅」扫描整篇文档。点击任意建议卡片，WPS 正文会自动跳转到对应段落。
        </div>
      )}

      {suggestions.map(sug => {
        const appliedLabel = appliedIds[sug.id]
        const expanded = !!expandedDiffIds[sug.id]
        return (
          <div
            key={sug.id}
            className={`wps-card interactive ${activeId === sug.id ? 'is-active' : ''}`}
            onClick={() => {
              setActiveId(sug.id)
              setExpandedDiffIds(prev => ({ ...prev, [sug.id]: true }))
              try {
                props.bridge.navigateToParagraph(sug.paragraphIndex, sug.targetSpan || sug.originalText)
              } catch (err) {
                props.onNotify('error', err instanceof Error ? err.message : String(err))
              }
            }}
          >
            <div className="wps-row between">
              <strong style={{ fontSize: '12px' }}>
                第 {sug.paragraphIndex + 1} 段 · {sug.commentOnly ? '核实批注' : '拟修订'}
              </strong>
              <div className="wps-row">
                {appliedLabel && (
                  <span className="wps-badge live">{appliedLabel}</span>
                )}
                <button
                  type="button"
                  className="wps-btn sm"
                  onClick={e => {
                    e.stopPropagation()
                    setActiveId(sug.id)
                    try {
                      props.bridge.navigateToParagraph(sug.paragraphIndex, sug.targetSpan || sug.originalText)
                    } catch (err) {
                      props.onNotify('error', err instanceof Error ? err.message : String(err))
                    }
                  }}
                >
                  定位
                </button>
                <button
                  type="button"
                  className="wps-btn sm"
                  onClick={e => {
                    e.stopPropagation()
                    toggleDiff(sug.id)
                  }}
                >
                  {expanded ? '收起 ▴' : '并排对比 ▾'}
                </button>
              </div>
            </div>
            <div className="wps-reason-text">{sug.reason}</div>
            {sug.findings && sug.findings.length > 0 && (
              <ul className="wps-findings">
                {sug.findings.map((f, i) => (
                  <li key={i}>{f}</li>
                ))}
              </ul>
            )}
            {expanded && (
              <DiffPreview
                original={sug.originalText}
                suggested={getSuggested(sug)}
                onSuggestedChange={
                  sug.commentOnly
                    ? undefined
                    : next => setEditedTexts(prev => ({ ...prev, [sug.id]: next }))
                }
              />
            )}
            <div className="wps-row" onClick={e => e.stopPropagation()}>
              {!sug.commentOnly && (
                <button
                  type="button"
                  className="wps-btn primary sm"
                  disabled={!!appliedLabel}
                  onClick={() => applySuggestion(sug, 'track-changes')}
                >
                  写入修订+批注
                </button>
              )}
              <button
                type="button"
                className="wps-btn sm"
                disabled={!!appliedLabel}
                onClick={() => applySuggestion(sug, 'comment-only')}
              >
                仅加批注
              </button>
              <button
                type="button"
                className="wps-btn sm"
                onClick={() => dismissSuggestion(sug.id)}
              >
                忽略
              </button>
            </div>
          </div>
        )
      })}
    </>
  )
}
