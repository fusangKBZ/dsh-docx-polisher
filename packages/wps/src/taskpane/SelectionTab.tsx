import { useCallback, useEffect, useState } from 'react'
import {
  createOpenAiLlmInvoker,
  runSelectionAiWithInvoker,
  type FormatTemplate,
  type OptimizeMode,
  type SelectionAiResponse,
} from '@docx-polisher/core'
import type { WpsAddinSettings } from '../settings-store.ts'
import type { WpsDocumentBridge } from '../wps-types.ts'
import { DiffPreview } from './DiffPreview.tsx'

const MODE_LABELS: Array<{ id: OptimizeMode; label: string }> = [
  { id: 'polish', label: '润色' },
  { id: 'rewrite', label: '重写' },
  { id: 'expand', label: '扩写' },
  { id: 'typo', label: '错字语法' },
  { id: 'proofread', label: '校稿' },
  { id: 'verify', label: '核实' },
  { id: 'custom', label: '自定义' },
]

const REWRITE_PRESETS: Array<{ id: string; label: string; directive: string }> = [
  { id: 'govdoc', label: '公文重构', directive: '按规范公文语体重构表达，强化主旨统领与书面庄重感' },
  { id: 'concise', label: '精炼有力', directive: '压减冗余修饰，用短句与强动词重构，突出核心结论与执行力度' },
  { id: 'fluent', label: '通俗流畅', directive: '打破生硬长句，重构为层次分明、自然流畅、易于快速阅读的专业表述' },
  { id: 'logic', label: '逻辑重组', directive: '重新梳理因果与递进逻辑，按“总—分”或“问题—举措—成效”结构重写' },
]

const EXPAND_PRESETS: Array<{ id: string; label: string; directive: string }> = [
  { id: 'moderate', label: '适度丰富(1.5×)', directive: '在原内容基础上适度丰富阐释与过渡衔接，扩写至约 1.5 倍篇幅' },
  { id: 'deep', label: '深度扩写(2–3×)', directive: '围绕核心主题充分展开背景逻辑、举措细节与预期成效，深度扩写至约 2–3 倍篇幅' },
  { id: 'measures', label: '补充举措细节', directive: '重点围绕落实路径、工作抓手、协同机制与保障措施进行具体化展开补充' },
  { id: 'structured', label: '条理分层展开', directive: '按递进或并列逻辑分层次展开论述（如“一是…二是…三是…”或先总后分），增强条理性与说服力' },
]

export function SelectionTab(props: {
  bridge: WpsDocumentBridge
  template: FormatTemplate
  settings: WpsAddinSettings
  triggerMode?: { seq: number; mode: OptimizeMode } | null
  onNotify: (kind: 'info' | 'success' | 'error', text: string) => void
  onNeedSettings: () => void
  onRefreshDocInfo?: () => void
}) {
  const [selectedText, setSelectedText] = useState('')
  const [paragraphIndex, setParagraphIndex] = useState<number | undefined>(undefined)
  const [endParagraphIndex, setEndParagraphIndex] = useState<number | undefined>(undefined)
  const [selectedParagraphs, setSelectedParagraphs] = useState<Array<{ index: number; text: string }> | undefined>(undefined)
  const [selectionStart, setSelectionStart] = useState<number | undefined>(undefined)
  const [selectionEnd, setSelectionEnd] = useState<number | undefined>(undefined)
  const [selectionDocName, setSelectionDocName] = useState<string | undefined>(undefined)
  const [contextBefore, setContextBefore] = useState('')
  const [contextAfter, setContextAfter] = useState('')
  const [mode, setMode] = useState<OptimizeMode>('polish')
  const [rewritePresetId, setRewritePresetId] = useState<string>('govdoc')
  const [rewriteDirection, setRewriteDirection] = useState('')
  const [expandPresetId, setExpandPresetId] = useState<string>('moderate')
  const [expandDirection, setExpandDirection] = useState('')
  const [customInstruction, setCustomInstruction] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<SelectionAiResponse | null>(null)
  const [editedSuggested, setEditedSuggested] = useState('')

  const applySelectionSnapshot = useCallback((sel: ReturnType<WpsDocumentBridge['getSelection']>) => {
    setSelectedText(prev => (prev === sel.text ? prev : sel.text))
    setParagraphIndex(sel.paragraphIndex)
    setEndParagraphIndex(sel.endParagraphIndex ?? sel.paragraphIndex)
    setSelectedParagraphs(sel.selectedParagraphs)
    setSelectionStart(sel.selectionStart)
    setSelectionEnd(sel.selectionEnd)
    setSelectionDocName(sel.documentFullName)
    setContextBefore(sel.contextBefore ?? '')
    setContextAfter(sel.contextAfter ?? '')
  }, [])

  const syncSelection = useCallback((options?: { explicit?: boolean }) => {
    try {
      props.onRefreshDocInfo?.()
      const sel = props.bridge.getSelection()
      if (sel.text.trim()) {
        applySelectionSnapshot(sel)
      } else if (options?.explicit) {
        props.onNotify('info', '当前 WPS 中未检测到划选文本，请在正文中拖选文字后再试')
      }
      return sel
    } catch (err) {
      props.onNotify('error', err instanceof Error ? err.message : String(err))
      return null
    }
  }, [applySelectionSnapshot, props])

  useEffect(() => {
    syncSelection()
    if (!props.settings.autoSyncSelection) return
    const timer = window.setInterval(() => {
      try {
        const sel = props.bridge.getSelection()
        if (sel.text.trim()) {
          applySelectionSnapshot(sel)
        }
      } catch {
        // Ignore transient COM busy state while user is typing
      }
    }, 1500)
    return () => window.clearInterval(timer)
  }, [applySelectionSnapshot, props.bridge, props.settings.autoSyncSelection, syncSelection])

  const runAi = useCallback(async (overrideMode?: OptimizeMode) => {
    const activeMode = overrideMode ?? mode
    const sel = syncSelection()
    const liveHasText = Boolean(sel?.text.trim())
    const targetText = (liveHasText ? sel!.text : selectedText).trim()
    if (!targetText) {
      props.onNotify('error', '请先在 WPS 正文中划选一段文字，或手动粘贴到选区框中')
      return
    }
    if (!props.settings.baseUrl.trim() || !props.settings.model.trim()) {
      props.onNotify('error', '请先在「模型设置」中配置 API 地址与模型名称')
      props.onNeedSettings()
      return
    }

    // Guard against clicking run after switching to another WPS document with no selection in the new doc
    if (!liveHasText && selectionDocName && sel?.documentFullName && sel.documentFullName !== selectionDocName) {
      props.onNotify('error', '检测到已切换 WPS 活动文档，请在新文档中重新划选正文片段后重试')
      return
    }

    setLoading(true)
    setResult(null)
    try {
      const snapshot = props.bridge.readSnapshot(props.template)
      const invoker = createOpenAiLlmInvoker(props.settings)
      const activeParaIdx = liveHasText ? sel?.paragraphIndex : paragraphIndex
      const activeEndIdx = liveHasText ? (sel?.endParagraphIndex ?? sel?.paragraphIndex) : endParagraphIndex
      const activeSelectedParas = liveHasText ? sel?.selectedParagraphs : selectedParagraphs
      const effectiveInstruction = (() => {
        if (activeMode === 'custom') return customInstruction
        if (activeMode === 'rewrite') {
          const preset = REWRITE_PRESETS.find(p => p.id === rewritePresetId)?.directive ?? ''
          return [preset, rewriteDirection.trim()].filter(Boolean).join('；') || undefined
        }
        if (activeMode === 'expand') {
          const preset = EXPAND_PRESETS.find(p => p.id === expandPresetId)?.directive ?? ''
          return [preset, expandDirection.trim()].filter(Boolean).join('；') || undefined
        }
        return undefined
      })()
      const res = await runSelectionAiWithInvoker(invoker, {
        paragraphs: snapshot.paragraphs,
        template: props.template,
        mode: activeMode,
        selectedText: targetText,
        paragraphIndex: activeParaIdx,
        endParagraphIndex: activeEndIdx,
        selectedParagraphs: activeSelectedParas,
        contextBefore: liveHasText ? sel?.contextBefore : contextBefore,
        contextAfter: liveHasText ? sel?.contextAfter : contextAfter,
        customInstruction: effectiveInstruction,
      })
      setResult(res)
      setEditedSuggested(res.suggestedText)
      props.onNotify('success', `已完成「${MODE_LABELS.find(m => m.id === activeMode)?.label ?? activeMode}」分析`)
    } catch (err) {
      props.onNotify('error', err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }, [
    contextAfter,
    contextBefore,
    customInstruction,
    endParagraphIndex,
    expandDirection,
    expandPresetId,
    mode,
    paragraphIndex,
    props,
    rewriteDirection,
    rewritePresetId,
    selectedParagraphs,
    selectedText,
    selectionDocName,
    syncSelection,
  ])

  useEffect(() => {
    if (!props.triggerMode) return
    setMode(props.triggerMode.mode)
    void runAi(props.triggerMode.mode)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.triggerMode?.seq])

  const applyAction = (action: 'track-changes' | 'comment-only' | 'replace') => {
    if (!result) return
    const nextText = editedSuggested || result.suggestedText
    try {
      const out = props.bridge.applyEdit({
        target: 'paragraph',
        paragraphIndex: result.paragraphIndex,
        endParagraphIndex: result.endParagraphIndex,
        paragraphMatches: result.paragraphMatches,
        selectionStart,
        selectionEnd,
        targetSpan: result.matchedSpan,
        originalText: result.originalParagraph,
        suggestedText: nextText,
        reason: result.reason,
        action,
        authorName: props.settings.authorName,
      })
      if (out.applied) {
        props.onNotify('success', out.message)
      } else {
        props.onNotify('error', out.message)
      }
    } catch (err) {
      props.onNotify('error', err instanceof Error ? err.message : String(err))
    }
  }

  const selectionRangeLabel = (() => {
    if (paragraphIndex === undefined) return ''
    if (endParagraphIndex !== undefined && endParagraphIndex > paragraphIndex) {
      return `(第 ${paragraphIndex + 1}–${endParagraphIndex + 1} 段 · 共 ${endParagraphIndex - paragraphIndex + 1} 段)`
    }
    return `(第 ${paragraphIndex + 1} 段)`
  })()

  const resultRangeLabel = (() => {
    if (!result) return ''
    if (result.endParagraphIndex !== undefined && result.endParagraphIndex > result.paragraphIndex) {
      return `第 ${result.paragraphIndex + 1}–${result.endParagraphIndex + 1} 段`
    }
    return `第 ${result.paragraphIndex + 1} 段`
  })()

  const copySuggested = async () => {
    if (!result) return
    try {
      await navigator.clipboard.writeText(editedSuggested || result.suggestedText)
      props.onNotify('success', '已复制修改建议到剪贴板')
    } catch {
      props.onNotify('error', '当前 WebView 限制了剪贴板访问，请手动复制文本')
    }
  }

  return (
    <>
      <div className="wps-card">
        <div className="wps-section-title">
          <span>当前 WPS 划选文本 {selectionRangeLabel}</span>
          <button type="button" className="wps-btn sm" onClick={() => syncSelection({ explicit: true })}>
            读取选区
          </button>
        </div>
        <textarea
          className="wps-textarea"
          value={selectedText}
          onChange={e => setSelectedText(e.target.value)}
          placeholder="在 WPS 正文中划选任意字句后自动同步，或点击「读取选区」"
        />
        <div className="wps-pill-group">
          {MODE_LABELS.map(item => (
            <button
              key={item.id}
              type="button"
              className={`wps-pill ${mode === item.id ? 'active' : ''}`}
              onClick={() => setMode(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        {mode === 'rewrite' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div className="wps-pill-group">
              {REWRITE_PRESETS.map(p => (
                <button
                  key={p.id}
                  type="button"
                  className={`wps-pill ${rewritePresetId === p.id ? 'active' : ''}`}
                  onClick={() => setRewritePresetId(p.id)}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <input
              className="wps-input"
              value={rewriteDirection}
              onChange={e => setRewriteDirection(e.target.value)}
              placeholder="可选：补充重写方向，例如“改写成汇报总结口吻”或“突出问题导向”"
            />
            <div style={{ fontSize: '11px', color: '#64748b' }}>
              以划选内容为参考深度重写；不虚构具体数字/日期/人名/文号（需填处自动标【待补充】）
            </div>
          </div>
        )}
        {mode === 'expand' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div className="wps-pill-group">
              {EXPAND_PRESETS.map(p => (
                <button
                  key={p.id}
                  type="button"
                  className={`wps-pill ${expandPresetId === p.id ? 'active' : ''}`}
                  onClick={() => setExpandPresetId(p.id)}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <input
              className="wps-input"
              value={expandDirection}
              onChange={e => setExpandDirection(e.target.value)}
              placeholder="可选：补充扩写重点，例如“着重展开落地保障措施与风险防控”"
            />
            <div style={{ fontSize: '11px', color: '#64748b' }}>
              以划选内容为纲领丰富扩写；不虚构具体数字/日期/人名/文号（需填处自动标【待补充】）
            </div>
          </div>
        )}
        {mode === 'custom' && (
          <input
            className="wps-input"
            value={customInstruction}
            onChange={e => setCustomInstruction(e.target.value)}
            placeholder="输入自定义审校指令，例如：压减字数 30% 并增强公文庄重感"
          />
        )}
        <button
          type="button"
          className="wps-btn primary"
          disabled={loading}
          onClick={() => void runAi()}
        >
          {loading ? 'AI 分析中...' : `开始${MODE_LABELS.find(m => m.id === mode)?.label ?? '分析'}`}
        </button>
      </div>

      {result && (
        <div className="wps-card">
          <div className="wps-section-title">
            <span>审校建议 · {resultRangeLabel}</span>
            <button
              type="button"
              className="wps-btn sm"
              onClick={() => {
                try {
                  props.bridge.navigateToParagraph(result.paragraphIndex, result.matchedSpan)
                } catch (err) {
                  props.onNotify('error', err instanceof Error ? err.message : String(err))
                }
              }}
            >
              定位原文
            </button>
          </div>
          <DiffPreview
            original={result.matchedSpan}
            suggested={editedSuggested || result.suggestedText}
            onSuggestedChange={setEditedSuggested}
          />
          <div style={{ fontSize: '12px', color: '#334155' }}>
            <strong>审校意见：</strong>
            {result.reason}
          </div>
          {result.findings.length > 0 && (
            <ul className="wps-findings">
              {result.findings.map((f, idx) => (
                <li key={idx}>{f}</li>
              ))}
            </ul>
          )}
          <div className="wps-row">
            <button
              type="button"
              className="wps-btn primary sm"
              onClick={() => applyAction('track-changes')}
            >
              写入修订+批注
            </button>
            <button
              type="button"
              className="wps-btn sm"
              onClick={() => applyAction('comment-only')}
            >
              仅加批注
            </button>
            <button
              type="button"
              className="wps-btn sm"
              onClick={() => applyAction('replace')}
            >
              直接替换
            </button>
            <button
              type="button"
              className="wps-btn sm"
              onClick={() => void copySuggested()}
            >
              复制
            </button>
          </div>
        </div>
      )}
    </>
  )
}
