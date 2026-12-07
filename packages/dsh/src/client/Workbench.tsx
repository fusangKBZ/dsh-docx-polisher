import React, { useCallback, useEffect, useRef, useState } from 'react'
import { diffChars } from 'diff'
import type { BetterSidebarService, TabComponentProps } from 'dsh-better-sidebar'
import type {
  DiagnosticCategory,
  FormatTemplate,
  InspectResult,
  OptimizeMode,
  ParagraphSuggestion,
} from '@docx-polisher/core'
import { createDocxPolisherApi } from './api-client.ts'
import { FormatSettings } from './FormatSettings.tsx'
import { ensurePolisherStyles } from './styles.ts'

type SubTab = 'inspect' | 'ai' | 'settings'

const CATEGORY_LABELS: Record<DiagnosticCategory, string> = {
  page: '页面版心',
  title: '主标题',
  salutation: '主送机关',
  heading: '标题层级',
  body: '正文排版',
  punctuation: '标点符号',
  spacing: '空格与空行',
  date: '成文日期',
  'page-number': '页码',
  table: '表格',
}

export function Workbench(props: TabComponentProps & { sidebar: BetterSidebarService }): React.ReactElement {
  const { sidebar, scope, tab } = props
  const api = useRef(createDocxPolisherApi(sidebar)).current

  const meta = (tab.meta ?? {}) as { path?: string; subTab?: SubTab }
  const [subTab, setSubTab] = useState<SubTab>(meta.subTab ?? 'inspect')
  const [docPath, setDocPath] = useState<string>(meta.path || tab.path || '')
  const [templates, setTemplates] = useState<FormatTemplate[]>([])
  const [activeTemplateId, setActiveTemplateId] = useState<string>('gbt9704')

  const [report, setReport] = useState<InspectResult | null>(null)
  const [selectedCategories, setSelectedCategories] = useState<Set<DiagnosticCategory>>(
    () => new Set(Object.keys(CATEGORY_LABELS) as DiagnosticCategory[]),
  )
  const [outputMode, setOutputMode] = useState<'track-changes' | 'clean'>('track-changes')
  const [addFormatComments, setAddFormatComments] = useState(true)

  const [aiMode, setAiMode] = useState<OptimizeMode>('polish')
  const [aiCustomPrompt, setAiCustomPrompt] = useState('')
  const [suggestions, setSuggestions] = useState<ParagraphSuggestion[]>([])
  const [aiCoverageText, setAiCoverageText] = useState<string | null>(null)
  const [selectedSugIds, setSelectedSugIds] = useState<Set<string>>(() => new Set())

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastOutput, setLastOutput] = useState<string | null>(null)

  useEffect(() => {
    ensurePolisherStyles()
  }, [])

  useEffect(() => {
    const m = (tab.meta ?? {}) as { path?: string; subTab?: SubTab }
    if (m.path && m.path !== docPath) setDocPath(m.path)
    else if (tab.path && tab.path !== docPath) setDocPath(tab.path)
    if (m.subTab) setSubTab(m.subTab)
  }, [tab.meta, tab.path])

  const loadTemplates = useCallback(async (overrideActiveId?: string) => {
    const res = await api.listTemplates()
    setTemplates(res.templates)
    const active = overrideActiveId ?? res.activeTemplateId
    setActiveTemplateId(active)
    const activeTpl = res.templates.find(t => t.id === active)
    if (activeTpl) {
      setOutputMode(activeTpl.output.defaultMode)
      setAddFormatComments(activeTpl.output.addFormatComments)
    }
    return active
  }, [api])

  const runInspect = useCallback(async (targetPath: string, tplId?: string) => {
    if (!targetPath.trim()) return
    setBusy(true)
    setError(null)
    try {
      const res = await api.inspectDoc(scope.sessionId, targetPath.trim(), tplId ?? activeTemplateId, scope.cwd)
      setReport(res)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }, [api, scope.sessionId, scope.cwd, activeTemplateId])

  useEffect(() => {
    void loadTemplates().then(active => {
      if (docPath) void runInspect(docPath, active)
    }).catch(err => setError(err instanceof Error ? err.message : String(err)))
  }, [])

  const handleApplyFormat = async (overrideTemplate?: FormatTemplate): Promise<void> => {
    if (!docPath.trim()) return
    setBusy(true)
    setError(null)
    try {
      const res = await api.applyChanges({
        sessionId: scope.sessionId,
        cwd: scope.cwd,
        sourcePath: docPath.trim(),
        templateId: overrideTemplate?.id ?? activeTemplateId,
        templateOverride: overrideTemplate,
        applyFormatFixes: true,
        fixCategories: [...selectedCategories],
        outputMode,
        addFormatComments,
      })
      setLastOutput(res.outputPath)
      setReport(res.inspectAfter)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  const handleRunDocumentAi = async (): Promise<void> => {
    if (!docPath.trim()) return
    setBusy(true)
    setError(null)
    try {
      const res = await api.optimizeDocument({
        sessionId: scope.sessionId,
        cwd: scope.cwd,
        path: docPath.trim(),
        templateId: activeTemplateId,
        mode: aiMode,
        customInstruction:
          aiMode === 'custom' || aiMode === 'rewrite' || aiMode === 'expand'
            ? aiCustomPrompt.trim() || undefined
            : undefined,
      })
      setSuggestions(res.suggestions)
      setSelectedSugIds(new Set(res.suggestions.map(s => s.id)))
      setAiCoverageText(
        res.analyzedParagraphs
          ? `已全篇分析全部 ${res.analyzedParagraphs} 段（共 ${res.batchCount ?? 1} 批）`
          : null,
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  const handleApplySuggestions = async (alsoFormat: boolean): Promise<void> => {
    if (!docPath.trim()) return
    const chosen = suggestions.filter(s => selectedSugIds.has(s.id))
    if (chosen.length === 0 && !alsoFormat) return
    setBusy(true)
    setError(null)
    try {
      const res = await api.applyChanges({
        sessionId: scope.sessionId,
        cwd: scope.cwd,
        sourcePath: docPath.trim(),
        templateId: activeTemplateId,
        applyFormatFixes: alsoFormat,
        fixCategories: [...selectedCategories],
        outputMode,
        addFormatComments,
        suggestions: chosen.map(s => ({
          paragraphIndex: s.paragraphIndex,
          targetSpan: s.targetSpan,
          originalText: s.originalText,
          suggestedText: s.suggestedText,
          reason: [s.reason, ...(s.findings ?? [])].join('\n'),
          action: s.commentOnly ? 'comment-only' : outputMode === 'clean' ? 'replace' : 'track-changes',
        })),
      })
      setLastOutput(res.outputPath)
      setReport(res.inspectAfter)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  const toggleCategory = (cat: DiagnosticCategory): void => {
    setSelectedCategories(prev => {
      const next = new Set(prev)
      if (next.has(cat)) next.delete(cat)
      else next.add(cat)
      return next
    })
  }

  return (
    <div className="dp-root">
      {/* Top navigation & file bar */}
      <div className="dp-toolbar">
        <div className="dp-seg">
          <button className={subTab === 'inspect' ? 'active' : ''} onClick={() => setSubTab('inspect')}>
            规范体检
          </button>
          <button className={subTab === 'ai' ? 'active' : ''} onClick={() => setSubTab('ai')}>
            AI 整篇优化
          </button>
          <button className={subTab === 'settings' ? 'active' : ''} onClick={() => setSubTab('settings')}>
            格式规范设置
          </button>
        </div>

        <div className="dp-row" style={{ flex: 1, minWidth: 200, justifyContent: 'flex-end' }}>
          <input
            className="dp-input"
            style={{ maxWidth: 280 }}
            placeholder="输入工作区 .docx 路径或从文件树右键打开…"
            value={docPath}
            onChange={e => setDocPath(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') void runInspect(docPath) }}
          />
          <button className="dp-btn" disabled={busy || !docPath.trim()} onClick={() => void runInspect(docPath)}>
            {busy ? '处理中…' : '扫描体检'}
          </button>
          {docPath.trim() && (
            <button
              className="dp-btn"
              onClick={() => sidebar.openFile(scope, docPath.trim())}
            >
              打开预览
            </button>
          )}
        </div>
      </div>

      {lastOutput && (
        <div className="dp-status-banner" style={{ background: 'rgba(22,163,74,0.09)', color: '#15803d' }}>
          <span>✓ 已生成优化文档：<strong>{lastOutput}</strong></span>
          <button className="dp-btn dp-btn-primary" onClick={() => sidebar.openFile(scope, lastOutput)}>
            在预览窗口查看修订与批注
          </button>
        </div>
      )}

      <div className="dp-scroll">
        {error && (
          <div className="dp-card" style={{ borderColor: '#dc2626', color: '#dc2626' }}>
            {error}
          </div>
        )}

        {subTab === 'settings' && (
          <FormatSettings
            api={api}
            sessionId={scope.sessionId}
            cwd={scope.cwd}
            currentDocPath={docPath.trim() || undefined}
            templates={templates}
            activeTemplateId={activeTemplateId}
            onTemplatesChanged={async (nextId) => {
              const active = await loadTemplates(nextId)
              if (docPath.trim()) await runInspect(docPath, active)
            }}
            onApplyToCurrentDoc={async (tpl) => {
              await handleApplyFormat(tpl)
              setSubTab('inspect')
            }}
          />
        )}

        {subTab === 'inspect' && (
          <div>
            <div className="dp-card">
              <div className="dp-card-title">
                <span>当前规范模板与输出方式</span>
                <div className="dp-row">
                  <select
                    className="dp-select"
                    style={{ width: 'auto' }}
                    value={activeTemplateId}
                    onChange={e => {
                      const nextId = e.target.value
                      setActiveTemplateId(nextId)
                      void api.setActiveTemplate(nextId)
                      if (docPath.trim()) void runInspect(docPath, nextId)
                    }}
                  >
                    {templates.map(t => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                  <button className="dp-btn" onClick={() => setSubTab('settings')}>自定义规则</button>
                </div>
              </div>

              <div className="dp-row" style={{ justifyContent: 'space-between', marginTop: 8 }}>
                <div className="dp-row">
                  <div className="dp-seg">
                    <button
                      className={outputMode === 'track-changes' ? 'active' : ''}
                      onClick={() => setOutputMode('track-changes')}
                    >
                      修订模式 + 批注
                    </button>
                    <button
                      className={outputMode === 'clean' ? 'active' : ''}
                      onClick={() => setOutputMode('clean')}
                    >
                      干净定稿副本
                    </button>
                  </div>
                  <label className="dp-row" style={{ fontSize: 12, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={addFormatComments}
                      onChange={e => setAddFormatComments(e.target.checked)}
                    />
                    <span>记录格式批注</span>
                  </label>
                </div>

                <button
                  className="dp-btn dp-btn-primary"
                  disabled={busy || !docPath.trim()}
                  onClick={() => void handleApplyFormat()}
                >
                  一键按模板修复并生成副本
                </button>
              </div>
            </div>

            {report ? (
              <>
                <div className="dp-card">
                  <div className="dp-row" style={{ justifyContent: 'space-between' }}>
                    <div className="dp-row">
                      <span
                        className={`dp-badge ${
                          report.score >= 85
                            ? 'dp-badge-good'
                            : report.score >= 60
                              ? 'dp-badge-warn'
                              : 'dp-badge-err'
                        }`}
                        style={{ fontSize: 13, padding: '4px 10px' }}
                      >
                        合规评分：{report.score} / 100
                      </span>
                      <span className="dp-badge dp-badge-err">错误 {report.summary.errorCount}</span>
                      <span className="dp-badge dp-badge-warn">警告 {report.summary.warningCount}</span>
                      <span className="dp-badge">段落 {report.summary.totalParagraphs}</span>
                    </div>
                    <span style={{ fontSize: 11, opacity: 0.7 }}>
                      页面：{report.page.widthMm ?? '?'}×{report.page.heightMm ?? '?'}mm · 边距 {report.page.marginTopMm ?? '?'}/{report.page.marginBottomMm ?? '?'}/{report.page.marginLeftMm ?? '?'}/{report.page.marginRightMm ?? '?'}mm
                    </span>
                  </div>

                  {/* Category fix toggles */}
                  <div className="dp-row" style={{ marginTop: 10 }}>
                    {(Object.keys(CATEGORY_LABELS) as DiagnosticCategory[]).map(cat => (
                      <label key={cat} className="dp-badge" style={{ cursor: 'pointer', gap: 4 }}>
                        <input
                          type="checkbox"
                          checked={selectedCategories.has(cat)}
                          onChange={() => toggleCategory(cat)}
                        />
                        <span>{CATEGORY_LABELS[cat]}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {report.diagnostics.length === 0 ? (
                  <div className="dp-card" style={{ color: '#15803d' }}>
                    ✓ 未发现格式违规项，该文档完全符合当前模板规范！
                  </div>
                ) : (
                  report.diagnostics.map(d => (
                    <div key={d.id} className="dp-card" style={{ padding: 10 }}>
                      <div className="dp-row" style={{ justifyContent: 'space-between', marginBottom: 4 }}>
                        <div className="dp-row">
                          <span
                            className={`dp-badge ${
                              d.severity === 'error'
                                ? 'dp-badge-err'
                                : d.severity === 'warning'
                                  ? 'dp-badge-warn'
                                  : ''
                            }`}
                          >
                            {d.severity === 'error' ? '错误' : d.severity === 'warning' ? '警告' : '提示'}
                          </span>
                          <strong>{d.title}</strong>
                          {d.paragraphIndex !== undefined && (
                            <span style={{ fontSize: 11, opacity: 0.65 }}>第 {d.paragraphIndex + 1} 段</span>
                          )}
                        </div>
                        <span className="dp-badge">{CATEGORY_LABELS[d.category]}</span>
                      </div>
                      <div style={{ fontSize: 12, opacity: 0.85 }}>{d.message}</div>
                      {d.excerpt && (
                        <div style={{ fontSize: 11, opacity: 0.65, marginTop: 3 }}>摘录：「{d.excerpt}…」</div>
                      )}
                    </div>
                  ))
                )}
              </>
            ) : (
              <div className="dp-card" style={{ opacity: 0.75 }}>
                请在上方输入 `.docx` 文件路径，或在文件树中点击任意 `.docx` 文档开始规范体检与划词 AI 审校。
              </div>
            )}
          </div>
        )}

        {subTab === 'ai' && (
          <div>
            <div className="dp-card">
              <div className="dp-card-title"><span>整篇 AI 内容优化 / 核实 / 校稿</span></div>
              <div className="dp-row" style={{ marginBottom: 8 }}>
                <div className="dp-seg">
                  <button className={aiMode === 'polish' ? 'active' : ''} onClick={() => setAiMode('polish')}>✨ 公文润色</button>
                  <button className={aiMode === 'rewrite' ? 'active' : ''} onClick={() => setAiMode('rewrite')}>🔄 深度重写</button>
                  <button className={aiMode === 'expand' ? 'active' : ''} onClick={() => setAiMode('expand')}>➕ 丰富扩写</button>
                  <button className={aiMode === 'verify' ? 'active' : ''} onClick={() => setAiMode('verify')}>🔍 核实查验</button>
                  <button className={aiMode === 'proofread' ? 'active' : ''} onClick={() => setAiMode('proofread')}>📝 错别字校稿</button>
                  <button className={aiMode === 'custom' ? 'active' : ''} onClick={() => setAiMode('custom')}>💬 自定义</button>
                </div>
                <button
                  className="dp-btn dp-btn-primary"
                  disabled={busy || !docPath.trim()}
                  onClick={() => void handleRunDocumentAi()}
                >
                  {busy ? 'AI 分析中…' : '开始整篇分析'}
                </button>
              </div>
              {(aiMode === 'custom' || aiMode === 'rewrite' || aiMode === 'expand') && (
                <input
                  className="dp-input"
                  placeholder={
                    aiMode === 'rewrite'
                      ? '可选：输入重写方向（例如：改写成领导讲话口吻、强化问题导向）…'
                      : aiMode === 'expand'
                        ? '可选：输入扩写重点（例如：着重补充落地举措与保障机制，约 1.5–2 倍篇幅）…'
                        : '输入整篇优化指令（例如：精简冗余表达、统一称谓口径）…'
                  }
                  value={aiCustomPrompt}
                  onChange={e => setAiCustomPrompt(e.target.value)}
                />
              )}
            </div>

            {suggestions.length > 0 && (
              <>
                <div className="dp-row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
                  <span style={{ fontSize: 12 }}>
                    {aiCoverageText ? `${aiCoverageText} · ` : ''}共 {suggestions.length} 条建议，已勾选 {selectedSugIds.size} 条
                  </span>
                  <div className="dp-row">
                    <button
                      className="dp-btn"
                      disabled={busy || selectedSugIds.size === 0}
                      onClick={() => void handleApplySuggestions(false)}
                    >
                      仅写入勾选的内容修订
                    </button>
                    <button
                      className="dp-btn dp-btn-primary"
                      disabled={busy}
                      onClick={() => void handleApplySuggestions(true)}
                    >
                      同时应用格式规范 + 内容修订
                    </button>
                  </div>
                </div>

                {suggestions.map(s => {
                  const checked = selectedSugIds.has(s.id)
                  return (
                    <div key={s.id} className="dp-card">
                      <div className="dp-row" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
                        <label className="dp-row" style={{ cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {
                              setSelectedSugIds(prev => {
                                const next = new Set(prev)
                                if (next.has(s.id)) next.delete(s.id)
                                else next.add(s.id)
                                return next
                              })
                            }}
                          />
                          <strong>第 {s.paragraphIndex + 1} 段</strong>
                          {s.commentOnly && <span className="dp-badge dp-badge-warn">仅批注</span>}
                        </label>
                        <span style={{ fontSize: 11, opacity: 0.7 }}>{s.reason}</span>
                      </div>

                      <div className="dp-diff-box">
                        {diffChars(s.originalText, s.suggestedText).map((part, idx) => (
                          <span
                            key={idx}
                            className={part.removed ? 'dp-diff-del' : part.added ? 'dp-diff-ins' : undefined}
                          >
                            {part.value}
                          </span>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
