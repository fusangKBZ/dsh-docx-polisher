import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  checkBasicTextIssues,
  createOpenAiLlmInvoker,
  runDocumentAiOptimizeWithInvoker,
  type BasicTextIssue,
  type BasicTextIssueKind,
  type FormatTemplate,
} from '@docx-polisher/core'
import type { WpsAddinSettings } from '../settings-store.ts'
import type { WpsDocumentBridge } from '../wps-types.ts'
import { DiffPreview } from './DiffPreview.tsx'

const KIND_LABELS: Record<BasicTextIssueKind, string> = {
  typo: '错别字',
  grammar: '语法病句',
  punctuation: '标点异常',
  duplication: '重复多字',
}

export function TypoCheckTab(props: {
  bridge: WpsDocumentBridge
  template: FormatTemplate
  settings: WpsAddinSettings
  triggerCheck?: { seq: number } | null
  onNotify: (kind: 'info' | 'success' | 'error', text: string) => void
  onNeedSettings: () => void
}) {
  const [issues, setIssues] = useState<BasicTextIssue[]>([])
  const [filterKind, setFilterKind] = useState<'all' | BasicTextIssueKind>('all')
  const [runningAi, setRunningAi] = useState(false)
  const [progress, setProgress] = useState<{ done: number; total: number }>({ done: 0, total: 0 })
  const [activeId, setActiveId] = useState<string | null>(null)
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({})
  const [appliedIds, setAppliedIds] = useState<Record<string, string>>({})
  const [editedTexts, setEditedTexts] = useState<Record<string, string>>({})
  const [lastCheckedStats, setLastCheckedStats] = useState<string>('')
  const abortRef = useRef<AbortController | null>(null)

  const runLocalScan = useCallback(() => {
    try {
      const snapshot = props.bridge.readSnapshot(props.template)
      const res = checkBasicTextIssues(snapshot.paragraphs)
      setIssues(res.issues)
      setAppliedIds({})
      setEditedTexts({})
      if (res.issues.length > 0) {
        const first = res.issues[0]!
        setActiveId(first.id)
        setExpandedIds({ [first.id]: true })
      } else {
        setActiveId(null)
        setExpandedIds({})
      }
      setLastCheckedStats(`本地秒查：已扫描 ${res.checkedParagraphs} 段，发现 ${res.issues.length} 处基础问题`)
      props.onNotify(
        res.issues.length === 0 ? 'success' : 'info',
        res.issues.length === 0
          ? `本地快检完成（${res.checkedParagraphs} 段），未发现高频错别字或明显标点/重复错误`
          : `本地快检完成：发现 ${res.issues.length} 处疑似基础问题，可进一步点击「AI 深度错字语法核查」排查语病`,
      )
    } catch (err) {
      props.onNotify('error', err instanceof Error ? err.message : String(err))
    }
  }, [props])

  const runAiTypoCheck = useCallback(async () => {
    if (!props.settings.baseUrl.trim() || !props.settings.model.trim()) {
      props.onNotify('error', '请先在「设置」中配置 API 地址与模型名称，或先使用上方「本地秒查（免 API）」')
      props.onNeedSettings()
      return
    }

    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setRunningAi(true)
    setProgress({ done: 0, total: 0 })

    try {
      const snapshot = props.bridge.readSnapshot(props.template)
      const localRes = checkBasicTextIssues(snapshot.paragraphs)
      const invoker = createOpenAiLlmInvoker(props.settings)
      const aiRes = await runDocumentAiOptimizeWithInvoker(invoker, {
        paragraphs: snapshot.paragraphs,
        template: props.template,
        mode: 'typo',
        concurrency: 3,
        signal: controller.signal,
        onProgress: (done, total) => setProgress({ done, total }),
      })

      const aiIssues: BasicTextIssue[] = aiRes.suggestions.map(s => ({
        id: `ai-${s.id}`,
        paragraphIndex: s.paragraphIndex,
        kind: s.issueCategory ?? 'typo',
        source: 'ai',
        targetSpan: s.targetSpan,
        originalText: s.originalText,
        suggestedText: s.suggestedText,
        reason: s.reason,
        findings: s.findings,
        commentOnly: s.commentOnly,
      }))

      // Merge local findings that aren't already covered by an AI finding on the same paragraph
      const aiParaSet = new Set(aiIssues.map(i => i.paragraphIndex))
      const merged = [
        ...aiIssues,
        ...localRes.issues.filter(li => !aiParaSet.has(li.paragraphIndex)),
      ].sort((a, b) => a.paragraphIndex - b.paragraphIndex)

      setIssues(merged)
      setAppliedIds({})
      setEditedTexts({})
      if (merged.length > 0) {
        const first = merged[0]!
        setActiveId(first.id)
        setExpandedIds({ [first.id]: true })
      } else {
        setActiveId(null)
        setExpandedIds({})
      }
      setLastCheckedStats(`AI 深度核查：已分析 ${aiRes.analyzedParagraphs} 段，检出 ${merged.length} 处错别字/语法问题`)
      props.onNotify(
        'success',
        `错字与语法深度核查完成：共检出 ${merged.length} 处基础问题（未改动正常文风）`,
      )
    } catch (err) {
      props.onNotify('error', err instanceof Error ? err.message : String(err))
    } finally {
      setRunningAi(false)
      abortRef.current = null
    }
  }, [props])

  useEffect(() => {
    if (!props.triggerCheck) return
    runLocalScan()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.triggerCheck?.seq])

  const counts = useMemo(() => {
    const c: Record<BasicTextIssueKind, number> = { typo: 0, grammar: 0, punctuation: 0, duplication: 0 }
    for (const item of issues) c[item.kind]++
    return c
  }, [issues])

  const visibleIssues = useMemo(
    () => (filterKind === 'all' ? issues : issues.filter(i => i.kind === filterKind)),
    [filterKind, issues],
  )

  const getSuggestedText = (item: BasicTextIssue): string => editedTexts[item.id] ?? item.suggestedText

  const applyIssue = (item: BasicTextIssue, action: 'track-changes' | 'comment-only' | 'replace') => {
    const effectiveSuggested = getSuggestedText(item)
    const isWholeParaEdited = effectiveSuggested !== item.suggestedText
    const useSpan = Boolean(item.targetSpan && item.suggestedSpan && !isWholeParaEdited)

    try {
      const res = props.bridge.applyEdit({
        target: 'paragraph',
        paragraphIndex: item.paragraphIndex,
        targetSpan: useSpan ? item.targetSpan : undefined,
        originalText: item.originalText,
        suggestedText: useSpan ? item.suggestedSpan! : effectiveSuggested,
        reason: item.reason,
        action: item.commentOnly && action === 'track-changes' ? 'comment-only' : action,
        authorName: props.settings.authorName,
      })
      if (res.applied) {
        setAppliedIds(prev => ({
          ...prev,
          [item.id]: action === 'comment-only' || item.commentOnly ? '已加批注' : '已写入修订',
        }))
        props.onNotify('success', `第 ${item.paragraphIndex + 1} 段：${res.message}`)
      }
    } catch (err) {
      props.onNotify('error', err instanceof Error ? err.message : String(err))
    }
  }

  const applyAllPending = () => {
    const pending = visibleIssues.filter(i => !appliedIds[i.id])
    if (pending.length === 0) return
    let ok = 0
    for (const item of pending) {
      const effectiveSuggested = getSuggestedText(item)
      const isWholeParaEdited = effectiveSuggested !== item.suggestedText
      const useSpan = Boolean(item.targetSpan && item.suggestedSpan && !isWholeParaEdited)
      try {
        const res = props.bridge.applyEdit({
          target: 'paragraph',
          paragraphIndex: item.paragraphIndex,
          targetSpan: useSpan ? item.targetSpan : undefined,
          originalText: item.originalText,
          suggestedText: useSpan ? item.suggestedSpan! : effectiveSuggested,
          reason: item.reason,
          action: item.commentOnly ? 'comment-only' : 'track-changes',
          authorName: props.settings.authorName,
        })
        if (res.applied) {
          ok++
          setAppliedIds(prev => ({
            ...prev,
            [item.id]: item.commentOnly ? '已加批注' : '已写入修订',
          }))
        }
      } catch {
        // continue
      }
    }
    props.onNotify('success', `批量纠错完成：成功处理 ${ok}/${pending.length} 处问题`)
  }

  const allExpanded = visibleIssues.length > 0 && visibleIssues.every(i => expandedIds[i.id])
  const toggleExpandAll = () => {
    if (allExpanded) {
      setExpandedIds({})
    } else {
      setExpandedIds(Object.fromEntries(visibleIssues.map(i => [i.id, true])))
    }
  }

  const pct = progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0
  const pendingCount = visibleIssues.filter(i => !appliedIds[i.id]).length

  return (
    <>
      <div className="wps-card">
        <div className="wps-section-title">
          <span>错别字与语法基础核查</span>
          <span className="wps-muted">只纠硬伤 · 不改写文风</span>
        </div>
        <div className="wps-muted">
          专项排查错别字、形近/同音字、多字漏字、病句搭配与标点错误；支持免 API 秒查与 AI 深度语法核查。
        </div>
        <div className="wps-row" style={{ gap: '6px' }}>
          <button
            type="button"
            className="wps-btn"
            style={{ flex: 1 }}
            disabled={runningAi}
            onClick={runLocalScan}
          >
            本地秒查（免 API）
          </button>
          <button
            type="button"
            className="wps-btn primary"
            style={{ flex: 1.25 }}
            disabled={runningAi}
            onClick={() => void runAiTypoCheck()}
          >
            {runningAi ? `AI 核查中 (${progress.done}/${progress.total || '?'})...` : 'AI 深度错字语法核查'}
          </button>
          {runningAi && (
            <button
              type="button"
              className="wps-btn danger"
              onClick={() => abortRef.current?.abort()}
            >
              停止
            </button>
          )}
        </div>
        {runningAi && progress.total > 0 && (
          <div className="wps-progress-bar">
            <div className="wps-progress-fill" style={{ width: `${pct}%` }} />
          </div>
        )}
        {lastCheckedStats && <div className="wps-muted">{lastCheckedStats}</div>}
      </div>

      {issues.length > 0 && (
        <>
          <div className="wps-filter-bar">
            {(
              [
                ['all', `全部 (${issues.length})`],
                ['typo', `错别字 (${counts.typo})`],
                ['grammar', `语法 (${counts.grammar})`],
                ['punctuation', `标点 (${counts.punctuation})`],
                ['duplication', `重复 (${counts.duplication})`],
              ] as Array<['all' | BasicTextIssueKind, string]>
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                className={`wps-filter-chip ${filterKind === k ? 'active' : ''}`}
                onClick={() => setFilterKind(k)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="wps-row between">
            <span className="wps-muted">
              当前显示 {visibleIssues.length} 处 · 待处理 {pendingCount} 处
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
        </>
      )}

      {issues.length === 0 && !runningAi && (
        <div className="wps-empty">
          点击「本地秒查」可零延迟排查高频错别字、重复字词与标点错误；点击「AI 深度错字语法核查」可全面扫描语法病句与上下文错别字。
        </div>
      )}

      {visibleIssues.map(item => {
        const appliedLabel = appliedIds[item.id]
        const expanded = !!expandedIds[item.id]
        const currentSuggested = getSuggestedText(item)
        return (
          <div
            key={item.id}
            className={`wps-card interactive ${activeId === item.id ? 'is-active' : ''}`}
            onClick={() => {
              setActiveId(item.id)
              setExpandedIds(prev => ({ ...prev, [item.id]: true }))
              try {
                props.bridge.navigateToParagraph(item.paragraphIndex, item.targetSpan || item.originalText)
              } catch (err) {
                props.onNotify('error', err instanceof Error ? err.message : String(err))
              }
            }}
          >
            <div className="wps-row between">
              <div className="wps-row">
                <strong style={{ fontSize: '12px' }}>第 {item.paragraphIndex + 1} 段</strong>
                <span className={`wps-kind-tag ${item.kind}`}>{KIND_LABELS[item.kind]}</span>
                <span className="wps-source-tag">{item.source === 'local' ? '本地规则' : 'AI 专检'}</span>
              </div>
              <div className="wps-row">
                {appliedLabel && <span className="wps-badge live">{appliedLabel}</span>}
                <button
                  type="button"
                  className="wps-btn sm"
                  onClick={e => {
                    e.stopPropagation()
                    setActiveId(item.id)
                    try {
                      props.bridge.navigateToParagraph(item.paragraphIndex, item.targetSpan || item.originalText)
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
                    setExpandedIds(prev => ({ ...prev, [item.id]: !prev[item.id] }))
                  }}
                >
                  {expanded ? '收起 ▴' : '并排对比 ▾'}
                </button>
              </div>
            </div>

            <div className="wps-reason-text">{item.reason}</div>

            {item.findings && item.findings.length > 0 && (
              <ul className="wps-findings">
                {item.findings.map((f, idx) => (
                  <li key={idx}>{f}</li>
                ))}
              </ul>
            )}

            {expanded && (
              <DiffPreview
                original={item.originalText}
                suggested={currentSuggested}
                onSuggestedChange={
                  item.commentOnly
                    ? undefined
                    : next => setEditedTexts(prev => ({ ...prev, [item.id]: next }))
                }
              />
            )}

            <div className="wps-row" onClick={e => e.stopPropagation()}>
              {!item.commentOnly && (
                <button
                  type="button"
                  className="wps-btn primary sm"
                  disabled={!!appliedLabel}
                  onClick={() => applyIssue(item, 'track-changes')}
                >
                  写入修订+批注
                </button>
              )}
              {!item.commentOnly && (
                <button
                  type="button"
                  className="wps-btn sm"
                  disabled={!!appliedLabel}
                  onClick={() => applyIssue(item, 'replace')}
                >
                  直接修正
                </button>
              )}
              <button
                type="button"
                className="wps-btn sm"
                disabled={!!appliedLabel}
                onClick={() => applyIssue(item, 'comment-only')}
              >
                仅加批注
              </button>
              <button
                type="button"
                className="wps-btn sm"
                onClick={() => setIssues(prev => prev.filter(x => x.id !== item.id))}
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
