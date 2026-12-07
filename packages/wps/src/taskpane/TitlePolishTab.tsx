import { useCallback, useEffect, useRef, useState } from 'react'
import {
  createOpenAiLlmInvoker,
  extractNumberedTitles,
  runTitlePolishWithInvoker,
  type ExtractedTitleItem,
  type FormatTemplate,
  type ParsedParagraph,
  type TitlePolishStyle,
  type TitlePolishSuggestion,
} from '@docx-polisher/core'
import type { WpsAddinSettings } from '../settings-store.ts'
import type { WpsDocumentBridge } from '../wps-types.ts'
import { DiffPreview } from './DiffPreview.tsx'

const STYLE_OPTIONS: Array<{ id: TitlePolishStyle; label: string }> = [
  { id: 'govdoc-verb', label: '公文动宾' },
  { id: 'parallel-concise', label: '对仗工整' },
  { id: 'ultra-brief', label: '极简核心' },
  { id: 'custom', label: '自定义' },
]

export function TitlePolishTab(props: {
  bridge: WpsDocumentBridge
  template: FormatTemplate
  settings: WpsAddinSettings
  triggerPolish?: { seq: number } | null
  onNotify: (kind: 'info' | 'success' | 'error', text: string) => void
  onNeedSettings: () => void
}) {
  const [scope, setScope] = useState<'selection' | 'document'>('selection')
  const [style, setStyle] = useState<TitlePolishStyle>('govdoc-verb')
  const [customInstruction, setCustomInstruction] = useState('')
  const [extracted, setExtracted] = useState<ExtractedTitleItem[]>([])
  const [scopeNote, setScopeNote] = useState('')
  const [running, setRunning] = useState(false)
  const [suggestions, setSuggestions] = useState<TitlePolishSuggestion[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({})
  const [appliedIds, setAppliedIds] = useState<Record<string, string>>({})
  const [editedHeadings, setEditedHeadings] = useState<Record<string, string>>({})
  const abortRef = useRef<AbortController | null>(null)

  const scanTitles = useCallback((overrideScope?: 'selection' | 'document'): ExtractedTitleItem[] => {
    const targetScope = overrideScope ?? scope
    try {
      const snapshot = props.bridge.readSnapshot(props.template)
      let sourceParas: ParsedParagraph[] = snapshot.paragraphs

      if (targetScope === 'selection') {
        const sel = props.bridge.getSelection()
        const selIndices = new Set((sel.selectedParagraphs ?? []).map(p => p.index))
        if (selIndices.size > 0 && sel.text.trim().length > 0) {
          sourceParas = snapshot.paragraphs.filter(p => selIndices.has(p.index))
          const items = extractNumberedTitles(sourceParas)
          setExtracted(items)
          setScopeNote(
            items.length > 0
              ? `已从划选的 ${sourceParas.length} 个段落中识别出 ${items.length} 条带序号标题/小标题`
              : `当前划选了 ${sourceParas.length} 段，但未检测到带序号的标题或小标题（可扩大划选范围或切换为「全篇标题」）`,
          )
          return items
        }

        // Fall back gracefully when nothing is selected
        const docItems = extractNumberedTitles(snapshot.paragraphs)
        setScope('document')
        setExtracted(docItems)
        setScopeNote(`未检测到正文划选，已自动扫描全篇共识别 ${docItems.length} 条带序号标题/小标题`)
        return docItems
      }

      const items = extractNumberedTitles(sourceParas)
      setExtracted(items)
      setScopeNote(`全篇共识别 ${items.length} 条带序号标题/小标题`)
      return items
    } catch (err) {
      props.onNotify('error', err instanceof Error ? err.message : String(err))
      return []
    }
  }, [props, scope])

  useEffect(() => {
    scanTitles()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const runPolish = useCallback(async (overrideScope?: 'selection' | 'document') => {
    const items = scanTitles(overrideScope)
    if (items.length === 0) {
      props.onNotify('error', '未识别到带序号的标题或小标题，请划选包含序号标题的段落或切换到「全篇标题」')
      return
    }
    if (!props.settings.baseUrl.trim() || !props.settings.model.trim()) {
      props.onNotify('error', '请先在「设置」中配置 API 地址与模型名称')
      props.onNeedSettings()
      return
    }

    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setRunning(true)
    setSuggestions([])
    setAppliedIds({})
    setEditedHeadings({})

    try {
      const invoker = createOpenAiLlmInvoker(props.settings)
      const res = await runTitlePolishWithInvoker(invoker, {
        items,
        template: props.template,
        style,
        customInstruction: style === 'custom' ? customInstruction : undefined,
        signal: controller.signal,
      })
      setSuggestions(res.suggestions)
      if (res.suggestions.length > 0) {
        setActiveId(res.suggestions[0]!.id)
        setExpandedIds(Object.fromEntries(res.suggestions.map(s => [s.id, true])))
      } else {
        setActiveId(null)
        setExpandedIds({})
      }
      props.onNotify(
        'success',
        `标题统筹润色完成：共分析 ${res.analyzedCount} 条标题，生成 ${res.suggestions.length} 条优化建议`,
      )
    } catch (err) {
      props.onNotify('error', err instanceof Error ? err.message : String(err))
    } finally {
      setRunning(false)
      abortRef.current = null
    }
  }, [customInstruction, props, scanTitles, style])

  useEffect(() => {
    if (!props.triggerPolish) return
    setScope('selection')
    const found = scanTitles('selection')
    if (found.length > 0 && props.settings.baseUrl.trim() && props.settings.model.trim()) {
      void runPolish('selection')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.triggerPolish?.seq])

  const getSuggested = (s: TitlePolishSuggestion): string => editedHeadings[s.id] ?? s.suggestedHeading

  const applyOne = (s: TitlePolishSuggestion, action: 'track-changes' | 'comment-only' | 'replace') => {
    try {
      const res = props.bridge.applyEdit({
        target: 'paragraph',
        paragraphIndex: s.paragraphIndex,
        targetSpan: s.targetSpan,
        originalText: s.originalHeading,
        suggestedText: getSuggested(s),
        reason: s.reason,
        action,
        authorName: props.settings.authorName,
      })
      if (res.applied) {
        setAppliedIds(prev => ({
          ...prev,
          [s.id]: action === 'comment-only' ? '已加批注' : action === 'replace' ? '已替换' : '已写入修订',
        }))
        props.onNotify('success', `第 ${s.paragraphIndex + 1} 段（${s.levelLabel}）：${res.message}`)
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
          targetSpan: s.targetSpan,
          originalText: s.originalHeading,
          suggestedText: getSuggested(s),
          reason: s.reason,
          action: 'track-changes',
          authorName: props.settings.authorName,
        })
        if (res.applied) {
          ok++
          setAppliedIds(prev => ({ ...prev, [s.id]: '已写入修订' }))
        }
      } catch {
        // continue remaining
      }
    }
    props.onNotify('success', `批量标题修订完成：成功写入 ${ok}/${pending.length} 条最小局部修订`)
  }

  const pendingCount = suggestions.filter(s => !appliedIds[s.id]).length
  const allExpanded = suggestions.length > 0 && suggestions.every(s => expandedIds[s.id])

  return (
    <>
      <div className="wps-card">
        <div className="wps-section-title">
          <span>层级标题与小标题统筹润色</span>
          <button type="button" className="wps-btn sm" onClick={() => scanTitles()}>
            重新提取标题
          </button>
        </div>
        <div className="wps-muted">
          识别带序号段落与段首小标题（一、/（一）/1./（1）/一是…），按层级统筹提升概括性、纲领性、简洁性与统一性。
        </div>

        <div className="wps-pill-group" style={{ gridTemplateColumns: '1fr 1fr' }}>
          <button
            type="button"
            className={`wps-pill ${scope === 'selection' ? 'active' : ''}`}
            onClick={() => {
              setScope('selection')
              scanTitles('selection')
            }}
          >
            划选范围（推荐）
          </button>
          <button
            type="button"
            className={`wps-pill ${scope === 'document' ? 'active' : ''}`}
            onClick={() => {
              setScope('document')
              scanTitles('document')
            }}
          >
            全篇带序号标题
          </button>
        </div>

        <div className="wps-pill-group">
          {STYLE_OPTIONS.map(opt => (
            <button
              key={opt.id}
              type="button"
              className={`wps-pill ${style === opt.id ? 'active' : ''}`}
              onClick={() => setStyle(opt.id)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {style === 'custom' && (
          <input
            className="wps-input"
            value={customInstruction}
            onChange={e => setCustomInstruction(e.target.value)}
            placeholder="例如：三级标题统一为“动词+4字宾语”结构，控制在10字以内"
          />
        )}

        <div className="wps-row">
          <button
            type="button"
            className="wps-btn primary"
            style={{ flex: 1 }}
            disabled={running}
            onClick={() => void runPolish()}
          >
            {running ? '正在按层级统筹润色...' : `开始润色（已识别 ${extracted.length} 条标题）`}
          </button>
          {running && (
            <button type="button" className="wps-btn danger" onClick={() => abortRef.current?.abort()}>
              停止
            </button>
          )}
        </div>

        {scopeNote && <div className="wps-spec-strip">{scopeNote}</div>}

        {extracted.length > 0 && suggestions.length === 0 && (
          <details open>
            <summary className="wps-muted" style={{ cursor: 'pointer' }}>
              已提取标题大纲预览（{extracted.length} 条，点击可跳转原文）
            </summary>
            <div className="wps-outline-preview">
              {extracted.map(it => (
                <div
                  key={it.id}
                  className="wps-outline-item"
                  style={{ paddingLeft: `${(it.level - 1) * 12 + 6}px` }}
                  onClick={() => {
                    try {
                      props.bridge.navigateToParagraph(it.paragraphIndex, it.headingSpan)
                    } catch (err) {
                      props.onNotify('error', err instanceof Error ? err.message : String(err))
                    }
                  }}
                >
                  <span className={`wps-level-tag l${it.level}`}>L{it.level}</span>
                  <span className="wps-outline-text">{it.headingSpan}</span>
                  {it.isInlineLeadIn && <span className="wps-source-tag">段首</span>}
                </div>
              ))}
            </div>
          </details>
        )}
      </div>

      {suggestions.length > 0 && (
        <div className="wps-row between">
          <span className="wps-muted">
            共 {suggestions.length} 条标题建议 · 待处理 {pendingCount} 条
          </span>
          <div className="wps-row">
            <button
              type="button"
              className="wps-btn sm"
              onClick={() =>
                setExpandedIds(
                  allExpanded ? {} : Object.fromEntries(suggestions.map(s => [s.id, true])),
                )
              }
            >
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

      {suggestions.map(s => {
        const appliedLabel = appliedIds[s.id]
        const expanded = !!expandedIds[s.id]
        return (
          <div
            key={s.id}
            className={`wps-card interactive ${activeId === s.id ? 'is-active' : ''}`}
            style={{ marginLeft: `${Math.min(24, (s.level - 1) * 8)}px` }}
            onClick={() => {
              setActiveId(s.id)
              setExpandedIds(prev => ({ ...prev, [s.id]: true }))
              try {
                props.bridge.navigateToParagraph(s.paragraphIndex, s.targetSpan || s.originalHeading)
              } catch (err) {
                props.onNotify('error', err instanceof Error ? err.message : String(err))
              }
            }}
          >
            <div className="wps-row between">
              <div className="wps-row">
                <span className={`wps-level-tag l${s.level}`}>{s.levelLabel}</span>
                <strong style={{ fontSize: '12px' }}>第 {s.paragraphIndex + 1} 段</strong>
                {s.isInlineLeadIn && <span className="wps-source-tag">段首小标题</span>}
              </div>
              <div className="wps-row">
                {appliedLabel && <span className="wps-badge live">{appliedLabel}</span>}
                <button
                  type="button"
                  className="wps-btn sm"
                  onClick={e => {
                    e.stopPropagation()
                    setActiveId(s.id)
                    try {
                      props.bridge.navigateToParagraph(s.paragraphIndex, s.targetSpan || s.originalHeading)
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
                    setExpandedIds(prev => ({ ...prev, [s.id]: !prev[s.id] }))
                  }}
                >
                  {expanded ? '收起 ▴' : '并排对比 ▾'}
                </button>
              </div>
            </div>

            {s.dimensions && s.dimensions.length > 0 && (
              <div className="wps-row">
                {s.dimensions.map((d, i) => (
                  <span key={i} className="wps-dim-tag">{d}</span>
                ))}
              </div>
            )}

            <div className="wps-reason-text">{s.reason}</div>

            {expanded && (
              <DiffPreview
                original={s.originalHeading}
                suggested={getSuggested(s)}
                onSuggestedChange={next => setEditedHeadings(prev => ({ ...prev, [s.id]: next }))}
              />
            )}

            <div className="wps-row" onClick={e => e.stopPropagation()}>
              <button
                type="button"
                className="wps-btn primary sm"
                disabled={!!appliedLabel}
                onClick={() => applyOne(s, 'track-changes')}
              >
                写入修订+批注
              </button>
              <button
                type="button"
                className="wps-btn sm"
                disabled={!!appliedLabel}
                onClick={() => applyOne(s, 'replace')}
              >
                直接替换
              </button>
              <button
                type="button"
                className="wps-btn sm"
                disabled={!!appliedLabel}
                onClick={() => applyOne(s, 'comment-only')}
              >
                仅加批注
              </button>
              <button
                type="button"
                className="wps-btn sm"
                onClick={() => setSuggestions(prev => prev.filter(x => x.id !== s.id))}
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
