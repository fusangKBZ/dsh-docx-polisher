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
  { id: 'typo', label: '错字语法' },
  { id: 'proofread', label: '校稿' },
  { id: 'verify', label: '核实' },
  { id: 'custom', label: '自定义' },
]

export function SelectionTab(props: {
  bridge: WpsDocumentBridge
  template: FormatTemplate
  settings: WpsAddinSettings
  triggerMode?: { seq: number; mode: OptimizeMode } | null
  onNotify: (kind: 'info' | 'success' | 'error', text: string) => void
  onNeedSettings: () => void
}) {
  const [selectedText, setSelectedText] = useState('')
  const [paragraphIndex, setParagraphIndex] = useState<number | undefined>(undefined)
  const [contextBefore, setContextBefore] = useState('')
  const [contextAfter, setContextAfter] = useState('')
  const [mode, setMode] = useState<OptimizeMode>('polish')
  const [customInstruction, setCustomInstruction] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<SelectionAiResponse | null>(null)
  const [editedSuggested, setEditedSuggested] = useState('')

  const syncSelection = useCallback(() => {
    try {
      const sel = props.bridge.getSelection()
      setSelectedText(sel.text)
      setParagraphIndex(sel.paragraphIndex)
      setContextBefore(sel.contextBefore ?? '')
      setContextAfter(sel.contextAfter ?? '')
      return sel
    } catch (err) {
      props.onNotify('error', err instanceof Error ? err.message : String(err))
      return null
    }
  }, [props])

  useEffect(() => {
    syncSelection()
    if (!props.settings.autoSyncSelection) return
    const timer = window.setInterval(() => {
      try {
        const sel = props.bridge.getSelection()
        if (sel.text.trim()) {
          setSelectedText(prev => (prev === sel.text ? prev : sel.text))
          setParagraphIndex(sel.paragraphIndex)
          setContextBefore(sel.contextBefore ?? '')
          setContextAfter(sel.contextAfter ?? '')
        }
      } catch {
        // Ignore transient COM busy state while user is typing
      }
    }, 1500)
    return () => window.clearInterval(timer)
  }, [props.bridge, props.settings.autoSyncSelection, syncSelection])

  const runAi = useCallback(async (overrideMode?: OptimizeMode) => {
    const activeMode = overrideMode ?? mode
    const sel = syncSelection()
    const targetText = (sel?.text || selectedText).trim()
    if (!targetText) {
      props.onNotify('error', '请先在 WPS 正文中划选一段文字，或手动粘贴到选区框中')
      return
    }
    if (!props.settings.baseUrl.trim() || !props.settings.model.trim()) {
      props.onNotify('error', '请先在「模型设置」中配置 API 地址与模型名称')
      props.onNeedSettings()
      return
    }

    setLoading(true)
    setResult(null)
    try {
      const snapshot = props.bridge.readSnapshot(props.template)
      const invoker = createOpenAiLlmInvoker(props.settings)
      const res = await runSelectionAiWithInvoker(invoker, {
        paragraphs: snapshot.paragraphs,
        template: props.template,
        mode: activeMode,
        selectedText: targetText,
        paragraphIndex: sel?.paragraphIndex ?? paragraphIndex,
        contextBefore: sel?.contextBefore ?? contextBefore,
        contextAfter: sel?.contextAfter ?? contextAfter,
        customInstruction: activeMode === 'custom' ? customInstruction : undefined,
      })
      setResult(res)
      setEditedSuggested(res.suggestedText)
      props.onNotify('success', `已完成「${MODE_LABELS.find(m => m.id === activeMode)?.label ?? activeMode}」分析`)
    } catch (err) {
      props.onNotify('error', err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }, [contextAfter, contextBefore, customInstruction, mode, paragraphIndex, props, selectedText, syncSelection])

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
          <span>当前 WPS 划选文本 {paragraphIndex !== undefined ? `(第 ${paragraphIndex + 1} 段)` : ''}</span>
          <button type="button" className="wps-btn sm" onClick={syncSelection}>
            读取选区
          </button>
        </div>
        <textarea
          className="wps-textarea"
          value={selectedText}
          onChange={e => setSelectedText(e.target.value)}
          placeholder="在 WPS 正文中划选任意字句后自动同步，或点击「读取选区」"
        />
        <div className="wps-pill-group cols-5">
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
            <span>审校建议 · 第 {result.paragraphIndex + 1} 段</span>
            <button
              type="button"
              className="wps-btn sm"
              onClick={() => props.bridge.navigateToParagraph(result.paragraphIndex)}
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
