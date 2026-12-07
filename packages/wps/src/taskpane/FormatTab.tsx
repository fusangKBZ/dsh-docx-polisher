import { useCallback, useEffect, useRef, useState } from 'react'
import {
  extractTemplateFromDocx,
  inspectDocumentSnapshot,
  type DiagnosticCategory,
  type FormatTemplate,
  type InspectResult,
  type PageNumberStyle,
} from '@docx-polisher/core'
import type { WpsAddinSettings } from '../settings-store.ts'
import type { WpsDocumentBridge } from '../wps-types.ts'

const FIX_CATEGORY_OPTIONS: Array<{ id: DiagnosticCategory; label: string }> = [
  { id: 'page', label: '纸张与页边距' },
  { id: 'title', label: '主标题样式' },
  { id: 'salutation', label: '主送机关' },
  { id: 'heading', label: '各级标题序数/样式' },
  { id: 'body', label: '正文字体/行距/缩进' },
  { id: 'punctuation', label: '中文全角标点' },
  { id: 'spacing', label: '段首手工空格' },
  { id: 'date', label: '阿拉伯数字日期' },
  { id: 'page-number', label: '页脚页码' },
]

export function FormatTab(props: {
  bridge: WpsDocumentBridge
  templates: FormatTemplate[]
  activeTemplate: FormatTemplate
  settings: WpsAddinSettings
  triggerFormat?: { seq: number; action: 'inspect' | 'quick-fix' } | null
  onSelectTemplate: (id: string) => Promise<void>
  onSaveTemplate: (tpl: FormatTemplate) => Promise<void>
  onResetTemplate: (id: string) => Promise<void>
  onDeleteTemplate: (id: string) => Promise<void>
  onNotify: (kind: 'info' | 'success' | 'error', text: string) => void
}) {
  const [inspectResult, setInspectResult] = useState<InspectResult | null>(null)
  const [selectedCats, setSelectedCats] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(FIX_CATEGORY_OPTIONS.map(c => [c.id, true])),
  )
  const [editingTemplate, setEditingTemplate] = useState(false)
  const [draft, setDraft] = useState<FormatTemplate>(props.activeTemplate)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    setDraft(props.activeTemplate)
  }, [props.activeTemplate])

  const runInspect = useCallback(() => {
    try {
      const snapshot = props.bridge.readSnapshot(props.activeTemplate)
      const res = inspectDocumentSnapshot(snapshot, props.activeTemplate)
      setInspectResult(res)
      props.onNotify(
        res.score >= 90 ? 'success' : 'info',
        `规范体检完成：${res.score}/100 分（错误 ${res.summary.errorCount} · 警告 ${res.summary.warningCount}）`,
      )
    } catch (err) {
      props.onNotify('error', err instanceof Error ? err.message : String(err))
    }
  }, [props])

  const runQuickFix = useCallback(() => {
    try {
      const categories = FIX_CATEGORY_OPTIONS.filter(c => selectedCats[c.id]).map(c => c.id)
      const out = props.bridge.applyFormatTemplate(props.activeTemplate, {
        categories,
        addFormatComments: props.activeTemplate.output.addFormatComments,
        authorName: props.settings.authorName,
      })
      const snapshot = props.bridge.readSnapshot(props.activeTemplate)
      const after = inspectDocumentSnapshot(snapshot, props.activeTemplate)
      setInspectResult(after)
      props.onNotify(
        'success',
        `一键排版完成：更新 ${out.paragraphsUpdated} 段样式、规范 ${out.textsNormalized} 段文本，当前得分 ${after.score}/100`,
      )
    } catch (err) {
      props.onNotify('error', err instanceof Error ? err.message : String(err))
    }
  }, [props, selectedCats])

  useEffect(() => {
    if (!props.triggerFormat) return
    if (props.triggerFormat.action === 'inspect') {
      runInspect()
    } else {
      runQuickFix()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.triggerFormat?.seq])

  const handleExtractFromDocx = async (file: File | undefined) => {
    if (!file) return
    try {
      const buf = await file.arrayBuffer()
      const name = file.name.replace(/\.docx$/i, '') + '（提取模板）'
      const extracted = await extractTemplateFromDocx(buf, name)
      await props.onSaveTemplate(extracted)
      await props.onSelectTemplate(extracted.id)
      props.onNotify('success', `已从「${file.name}」自动提取并切换为新模板`)
    } catch (err) {
      props.onNotify('error', err instanceof Error ? err.message : String(err))
    }
  }

  const scoreClass = !inspectResult
    ? 'mid'
    : inspectResult.score >= 85
      ? 'good'
      : inspectResult.score >= 60
        ? 'mid'
        : 'bad'

  return (
    <>
      <div className="wps-card">
        <div className="wps-section-title">
          <span>规范模板选择</span>
          <div className="wps-row">
            <button
              type="button"
              className="wps-btn sm"
              onClick={() => fileInputRef.current?.click()}
            >
              从 .docx 提取
            </button>
            <button
              type="button"
              className="wps-btn sm"
              onClick={() => setEditingTemplate(v => !v)}
            >
              {editingTemplate ? '收起参数' : '编辑模板'}
            </button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".docx"
            style={{ display: 'none' }}
            onChange={e => {
              void handleExtractFromDocx(e.target.files?.[0])
              e.target.value = ''
            }}
          />
        </div>

        <select
          className="wps-select"
          value={props.activeTemplate.id}
          onChange={e => void props.onSelectTemplate(e.target.value)}
        >
          {props.templates.map(tpl => (
            <option key={tpl.id} value={tpl.id}>
              {tpl.name} [{tpl.badge}]
            </option>
          ))}
        </select>
        <div className="wps-muted">{props.activeTemplate.description}</div>
        <div className="wps-spec-strip">
          <span>
            页码：
            {props.activeTemplate.page.pageNumberStyle === 'none'
              ? '不添加'
              : `${props.activeTemplate.page.pageNumberFont ?? (props.activeTemplate.page.pageNumberStyle === 'gbt' ? '宋体' : props.activeTemplate.body.enFont)} ${props.activeTemplate.page.pageNumberSizePt ?? (props.activeTemplate.page.pageNumberStyle === 'gbt' ? 14 : 10.5)}pt · ${(props.activeTemplate.page.pageNumberDuplex ?? props.activeTemplate.page.pageNumberStyle === 'gbt') ? '双面奇右偶左' : '单面居中'}`}
          </span>
        </div>

        {editingTemplate && (
          <div style={{ borderTop: '1px solid var(--border)', paddingTop: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div className="wps-field">
              <label>模板名称</label>
              <input
                className="wps-input"
                value={draft.name}
                onChange={e => setDraft({ ...draft, name: e.target.value })}
              />
            </div>
            <div className="wps-grid-2">
              <div className="wps-field">
                <label>上/下边距 (mm)</label>
                <div className="wps-row">
                  <input
                    className="wps-input"
                    type="number"
                    value={draft.page.marginTopMm}
                    onChange={e => setDraft({ ...draft, page: { ...draft.page, marginTopMm: Number(e.target.value) } })}
                  />
                  <input
                    className="wps-input"
                    type="number"
                    value={draft.page.marginBottomMm}
                    onChange={e => setDraft({ ...draft, page: { ...draft.page, marginBottomMm: Number(e.target.value) } })}
                  />
                </div>
              </div>
              <div className="wps-field">
                <label>左/右边距 (mm)</label>
                <div className="wps-row">
                  <input
                    className="wps-input"
                    type="number"
                    value={draft.page.marginLeftMm}
                    onChange={e => setDraft({ ...draft, page: { ...draft.page, marginLeftMm: Number(e.target.value) } })}
                  />
                  <input
                    className="wps-input"
                    type="number"
                    value={draft.page.marginRightMm}
                    onChange={e => setDraft({ ...draft, page: { ...draft.page, marginRightMm: Number(e.target.value) } })}
                  />
                </div>
              </div>
            </div>
            <div className="wps-grid-2">
              <div className="wps-field">
                <label>正文中文字体</label>
                <input
                  className="wps-input"
                  value={draft.body.zhFont}
                  onChange={e => setDraft({ ...draft, body: { ...draft.body, zhFont: e.target.value } })}
                />
              </div>
              <div className="wps-field">
                <label>正文字号 (pt) / 行距值</label>
                <div className="wps-row">
                  <input
                    className="wps-input"
                    type="number"
                    step="0.5"
                    value={draft.body.fontSizePt}
                    onChange={e => setDraft({ ...draft, body: { ...draft.body, fontSizePt: Number(e.target.value) } })}
                  />
                  <input
                    className="wps-input"
                    type="number"
                    step="0.5"
                    value={draft.body.lineValue}
                    onChange={e => setDraft({ ...draft, body: { ...draft.body, lineValue: Number(e.target.value) } })}
                  />
                </div>
              </div>
            </div>
            <div className="wps-grid-2">
              <div className="wps-field">
                <label>页码版式</label>
                <select
                  className="wps-select"
                  value={draft.page.pageNumberStyle}
                  onChange={e => {
                    const nextStyle = e.target.value as PageNumberStyle
                    setDraft({
                      ...draft,
                      page: {
                        ...draft.page,
                        pageNumberStyle: nextStyle,
                        pageNumberDuplex: nextStyle === 'gbt' ? true : false,
                        pageNumberFont: draft.page.pageNumberFont ?? '宋体',
                        pageNumberSizePt: nextStyle === 'gbt' ? 14 : (draft.page.pageNumberSizePt ?? 10.5),
                      },
                    })
                  }}
                >
                  <option value="gbt">公文一字线 (— 1 —)</option>
                  <option value="center">纯数字页码</option>
                  <option value="none">不添加/不检查</option>
                </select>
              </div>
              <div className="wps-field">
                <label>页码字体 / 字号 (14=四号)</label>
                <div className="wps-row">
                  <input
                    className="wps-input"
                    value={draft.page.pageNumberFont ?? '宋体'}
                    onChange={e => setDraft({ ...draft, page: { ...draft.page, pageNumberFont: e.target.value } })}
                  />
                  <input
                    className="wps-input"
                    type="number"
                    step="0.5"
                    value={draft.page.pageNumberSizePt ?? (draft.page.pageNumberStyle === 'gbt' ? 14 : 10.5)}
                    onChange={e => setDraft({ ...draft, page: { ...draft.page, pageNumberSizePt: Number(e.target.value) } })}
                  />
                </div>
              </div>
            </div>
            {draft.page.pageNumberStyle !== 'none' && (
              <label className="wps-check-row">
                <input
                  type="checkbox"
                  checked={draft.page.pageNumberDuplex ?? draft.page.pageNumberStyle === 'gbt'}
                  onChange={e => setDraft({ ...draft, page: { ...draft.page, pageNumberDuplex: e.target.checked } })}
                />
                <span>双面打印版式（开启奇偶页不同：奇数页居右空一字，偶数页居左空一字）</span>
              </label>
            )}
            <div className="wps-row">
              <button
                type="button"
                className="wps-btn primary sm"
                onClick={async () => {
                  await props.onSaveTemplate(draft)
                  setEditingTemplate(false)
                  props.onNotify('success', `已保存模板「${draft.name}」`)
                }}
              >
                保存模板
              </button>
              {draft.builtin ? (
                <button
                  type="button"
                  className="wps-btn sm"
                  onClick={async () => {
                    await props.onResetTemplate(draft.id)
                    props.onNotify('info', '已恢复内置模板默认参数')
                  }}
                >
                  重置默认
                </button>
              ) : (
                <button
                  type="button"
                  className="wps-btn danger sm"
                  onClick={async () => {
                    await props.onDeleteTemplate(draft.id)
                    setEditingTemplate(false)
                    props.onNotify('info', '已删除自定义模板')
                  }}
                >
                  删除模板
                </button>
              )}
            </div>
          </div>
        )}

        <div className="wps-row" style={{ gap: '6px' }}>
          <button type="button" className="wps-btn" style={{ flex: 1 }} onClick={runInspect}>
            立即规范体检
          </button>
          <button type="button" className="wps-btn primary" style={{ flex: 1 }} onClick={runQuickFix}>
            一键规范排版
          </button>
        </div>

        <details>
          <summary className="wps-muted" style={{ cursor: 'pointer' }}>
            选择一键排版修复范围（已选 {FIX_CATEGORY_OPTIONS.filter(c => selectedCats[c.id]).length}/{FIX_CATEGORY_OPTIONS.length}）
          </summary>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px', marginTop: '6px' }}>
            {FIX_CATEGORY_OPTIONS.map(cat => (
              <label key={cat.id} style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px' }}>
                <input
                  type="checkbox"
                  checked={!!selectedCats[cat.id]}
                  onChange={e => setSelectedCats(prev => ({ ...prev, [cat.id]: e.target.checked }))}
                />
                {cat.label}
              </label>
            ))}
          </div>
        </details>
      </div>

      {inspectResult && (
        <>
          <div className="wps-card">
            <div className="wps-score-box">
              <div>
                <div className="wps-muted">当前模板合规评分</div>
                <div className="wps-muted" style={{ marginTop: '2px' }}>
                  正文 {inspectResult.summary.totalParagraphs} 段 · 错误 {inspectResult.summary.errorCount} · 警告 {inspectResult.summary.warningCount}
                </div>
              </div>
              <div className={`wps-score-num ${scoreClass}`}>
                {inspectResult.score}
                <span style={{ fontSize: '12px', fontWeight: 500 }}>/100</span>
              </div>
            </div>
          </div>

          {inspectResult.diagnostics.length === 0 ? (
            <div className="wps-card" style={{ textAlign: 'center', color: 'var(--success)', fontWeight: 600 }}>
              文档完全符合「{inspectResult.templateName}」规范，未检测到格式违规项。
            </div>
          ) : (
            inspectResult.diagnostics.map(diag => (
              <div
                key={diag.id}
                className={`wps-card ${diag.paragraphIndex !== undefined ? 'interactive' : ''}`}
                onClick={() => {
                  if (diag.paragraphIndex !== undefined) {
                    try {
                      props.bridge.navigateToParagraph(diag.paragraphIndex)
                    } catch (err) {
                      props.onNotify('error', err instanceof Error ? err.message : String(err))
                    }
                  }
                }}
              >
                <div className="wps-row between">
                  <strong style={{ fontSize: '12px' }}>{diag.title}</strong>
                  <span className={`wps-diag-tag ${diag.severity}`}>
                    {diag.severity === 'error' ? '错误' : diag.severity === 'warning' ? '警告' : '提示'}
                  </span>
                </div>
                <div style={{ fontSize: '12px', color: '#334155' }}>{diag.message}</div>
                <div className="wps-muted">
                  {diag.paragraphIndex !== undefined ? `点击定位第 ${diag.paragraphIndex + 1} 段 · ` : ''}
                  建议：{diag.suggestion}
                </div>
              </div>
            ))
          )}
        </>
      )}
    </>
  )
}
