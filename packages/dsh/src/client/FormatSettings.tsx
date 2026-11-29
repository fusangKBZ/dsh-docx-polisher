import React, { useEffect, useState } from 'react'
import type {
  FormatTemplate,
  HeadingLevelRule,
  LineSpacingRule,
  PageNumberStyle,
  PaperSizeId,
  ParagraphAlignment,
} from '@docx-polisher/core'
import type { DocxPolisherApiClient } from './api-client.ts'

interface FormatSettingsProps {
  api: DocxPolisherApiClient
  sessionId: string
  cwd?: string
  currentDocPath?: string
  templates: FormatTemplate[]
  activeTemplateId: string
  onTemplatesChanged: (nextActiveId: string) => Promise<void>
  onApplyToCurrentDoc?: (template: FormatTemplate) => Promise<void>
}

export function FormatSettings(props: FormatSettingsProps): React.ReactElement {
  const { api, sessionId, cwd, currentDocPath, templates, activeTemplateId, onTemplatesChanged, onApplyToCurrentDoc } = props
  const [selectedId, setSelectedId] = useState(activeTemplateId)
  const [draft, setDraft] = useState<FormatTemplate | null>(null)
  const [saving, setSaving] = useState(false)
  const [statusMsg, setStatusMsg] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const found = templates.find(t => t.id === selectedId) ?? templates.find(t => t.id === activeTemplateId) ?? templates[0]
    if (found) {
      setSelectedId(found.id)
      setDraft(JSON.parse(JSON.stringify(found)) as FormatTemplate)
    }
  }, [templates, selectedId, activeTemplateId])

  if (!draft) {
    return <div style={{ padding: 16, opacity: 0.7 }}>正在加载规范模板…</div>
  }

  const updateDraft = (mutator: (t: FormatTemplate) => void): void => {
    const next = JSON.parse(JSON.stringify(draft)) as FormatTemplate
    mutator(next)
    setDraft(next)
  }

  const handleSave = async (applyDoc = false): Promise<void> => {
    setSaving(true)
    setError(null)
    setStatusMsg(null)
    try {
      const saved = await api.saveTemplate(draft, true)
      await onTemplatesChanged(saved.id)
      setSelectedId(saved.id)
      if (applyDoc && onApplyToCurrentDoc) {
        await onApplyToCurrentDoc(saved)
        setStatusMsg(`已保存「${saved.name}」并应用到当前文档`)
      } else {
        setStatusMsg(`已保存并激活模板「${saved.name}」`)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setSaving(false)
    }
  }

  const handleNewCustom = (): void => {
    const copy = JSON.parse(JSON.stringify(draft)) as FormatTemplate
    copy.id = `custom-${Date.now()}`
    copy.name = `${draft.name}（自定义）`
    copy.badge = '自定义'
    copy.builtin = false
    copy.category = 'custom'
    setDraft(copy)
    setStatusMsg('已创建新自定义模板草稿，调整参数后点击「保存模板」生效')
  }

  const handleExtractFromCurrent = async (): Promise<void> => {
    if (!currentDocPath) {
      setError('请先打开一份 .docx 文档，再从该文档提取格式规范')
      return
    }
    setSaving(true)
    setError(null)
    try {
      const extracted = await api.extractTemplateFromDocx(sessionId, currentDocPath, undefined, cwd)
      await onTemplatesChanged(extracted.id)
      setSelectedId(extracted.id)
      setStatusMsg(`已从当前文档提取规范并保存为「${extracted.name}」`)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setSaving(false)
    }
  }

  const handleResetOrDelete = async (): Promise<void> => {
    setSaving(true)
    setError(null)
    try {
      if (draft.builtin) {
        await api.resetTemplate(draft.id)
        await onTemplatesChanged(draft.id)
        setStatusMsg(`已将「${draft.name}」重置为内置默认参数`)
      } else {
        await api.deleteTemplate(draft.id)
        await onTemplatesChanged('gbt9704')
        setSelectedId('gbt9704')
        setStatusMsg('已删除自定义模板')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setSaving(false)
    }
  }

  const updateHeading = (idx: number, patch: Partial<HeadingLevelRule>): void => {
    updateDraft(t => {
      const item = t.headings[idx]
      if (item) Object.assign(item, patch)
    })
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Template selector strip */}
      <div className="dp-card">
        <div className="dp-card-title">
          <span>选择规范模板</span>
          <div className="dp-row">
            <button className="dp-btn" disabled={saving} onClick={handleNewCustom}>+ 新建自定义模板</button>
            {currentDocPath && (
              <button className="dp-btn" disabled={saving} onClick={() => void handleExtractFromCurrent()}>
                从当前 .docx 提取规范
              </button>
            )}
          </div>
        </div>
        <div className="dp-grid-3">
          {templates.map(t => (
            <button
              key={t.id}
              className={`dp-template-card ${t.id === draft.id ? 'active' : ''}`}
              onClick={() => {
                setSelectedId(t.id)
                setStatusMsg(null)
                void api.setActiveTemplate(t.id).then(() => onTemplatesChanged(t.id))
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                <strong style={{ fontSize: 12 }}>{t.name}</strong>
                <span className="dp-badge">{t.badge}</span>
              </div>
              <span style={{ fontSize: 11, opacity: 0.72, lineHeight: 1.4 }}>{t.description}</span>
            </button>
          ))}
        </div>
      </div>

      {error && <div className="dp-card" style={{ borderColor: '#dc2626', color: '#dc2626' }}>{error}</div>}
      {statusMsg && <div className="dp-card" style={{ borderColor: '#16a34a', color: '#15803d' }}>✓ {statusMsg}</div>}

      {/* Basic identity */}
      <div className="dp-card">
        <div className="dp-card-title"><span>模板基本信息</span></div>
        <div className="dp-grid-2">
          <div className="dp-field">
            <label>模板名称</label>
            <input
              className="dp-input"
              value={draft.name}
              onChange={e => updateDraft(t => { t.name = e.target.value })}
            />
          </div>
          <div className="dp-field">
            <label>修订 / 批注署名作者</label>
            <input
              className="dp-input"
              value={draft.output.authorName}
              onChange={e => updateDraft(t => { t.output.authorName = e.target.value })}
            />
          </div>
        </div>
      </div>

      {/* Section 1: Page & margins */}
      <div className="dp-card">
        <div className="dp-card-title">
          <span>1. 页面与版心设置</span>
          <span className="dp-badge">
            {draft.page.paperSize} · {draft.page.marginTopMm}/{draft.page.marginBottomMm}/{draft.page.marginLeftMm}/{draft.page.marginRightMm} mm
          </span>
        </div>
        <div className="dp-grid-4">
          <div className="dp-field">
            <label>纸张规格</label>
            <select
              className="dp-select"
              value={draft.page.paperSize}
              onChange={e => updateDraft(t => { t.page.paperSize = e.target.value as PaperSizeId })}
            >
              <option value="A4">A4 (210×297mm)</option>
              <option value="B5">B5 (176×250mm)</option>
              <option value="Letter">Letter</option>
            </select>
          </div>
          <div className="dp-field">
            <label>上边距 / 天头 (mm)</label>
            <input
              className="dp-input"
              type="number"
              step="0.5"
              value={draft.page.marginTopMm}
              onChange={e => updateDraft(t => { t.page.marginTopMm = Number(e.target.value) })}
            />
          </div>
          <div className="dp-field">
            <label>下边距 (mm)</label>
            <input
              className="dp-input"
              type="number"
              step="0.5"
              value={draft.page.marginBottomMm}
              onChange={e => updateDraft(t => { t.page.marginBottomMm = Number(e.target.value) })}
            />
          </div>
          <div className="dp-field">
            <label>左边距 / 订口 (mm)</label>
            <input
              className="dp-input"
              type="number"
              step="0.5"
              value={draft.page.marginLeftMm}
              onChange={e => updateDraft(t => { t.page.marginLeftMm = Number(e.target.value) })}
            />
          </div>
          <div className="dp-field">
            <label>右边距 (mm)</label>
            <input
              className="dp-input"
              type="number"
              step="0.5"
              value={draft.page.marginRightMm}
              onChange={e => updateDraft(t => { t.page.marginRightMm = Number(e.target.value) })}
            />
          </div>
          <div className="dp-field">
            <label>每页行数 (网格)</label>
            <input
              className="dp-input"
              type="number"
              value={draft.page.gridLinesPerPage}
              onChange={e => updateDraft(t => { t.page.gridLinesPerPage = Number(e.target.value) })}
            />
          </div>
          <div className="dp-field">
            <label>每行字数 (网格)</label>
            <input
              className="dp-input"
              type="number"
              value={draft.page.gridCharsPerLine}
              onChange={e => updateDraft(t => { t.page.gridCharsPerLine = Number(e.target.value) })}
            />
          </div>
          <div className="dp-field">
            <label>页脚页码样式</label>
            <select
              className="dp-select"
              value={draft.page.pageNumberStyle}
              onChange={e => updateDraft(t => { t.page.pageNumberStyle = e.target.value as PageNumberStyle })}
            >
              <option value="gbt">公文一字线 (— 1 —)</option>
              <option value="center">底部居中数字</option>
              <option value="none">不检查页码</option>
            </select>
          </div>
        </div>
      </div>

      {/* Section 2: Paragraph & body typography */}
      <div className="dp-card">
        <div className="dp-card-title"><span>2. 正文与段落格式</span></div>
        <div className="dp-grid-3">
          <div className="dp-field">
            <label>正文中文字体</label>
            <input
              className="dp-input"
              value={draft.body.zhFont}
              onChange={e => updateDraft(t => { t.body.zhFont = e.target.value })}
            />
          </div>
          <div className="dp-field">
            <label>西文与数字字体</label>
            <input
              className="dp-input"
              value={draft.body.enFont}
              onChange={e => updateDraft(t => { t.body.enFont = e.target.value })}
            />
          </div>
          <div className="dp-field">
            <label>正文字号 (pt)</label>
            <input
              className="dp-input"
              type="number"
              step="0.5"
              value={draft.body.fontSizePt}
              onChange={e => updateDraft(t => { t.body.fontSizePt = Number(e.target.value) })}
            />
          </div>
          <div className="dp-field">
            <label>行距模式</label>
            <select
              className="dp-select"
              value={draft.body.lineRule}
              onChange={e => updateDraft(t => { t.body.lineRule = e.target.value as LineSpacingRule })}
            >
              <option value="exact">固定值 (磅)</option>
              <option value="multiple">多倍行距</option>
            </select>
          </div>
          <div className="dp-field">
            <label>{draft.body.lineRule === 'exact' ? '固定行距 (pt)' : '多倍行距倍数'}</label>
            <input
              className="dp-input"
              type="number"
              step="0.5"
              value={draft.body.lineValue}
              onChange={e => updateDraft(t => { t.body.lineValue = Number(e.target.value) })}
            />
          </div>
          <div className="dp-field">
            <label>首行缩进 (字符)</label>
            <input
              className="dp-input"
              type="number"
              step="0.5"
              value={draft.body.firstLineChars}
              onChange={e => updateDraft(t => { t.body.firstLineChars = Number(e.target.value) })}
            />
          </div>
          <div className="dp-field">
            <label>正文对齐方式</label>
            <select
              className="dp-select"
              value={draft.body.align}
              onChange={e => updateDraft(t => { t.body.align = e.target.value as ParagraphAlignment })}
            >
              <option value="both">两端对齐</option>
              <option value="left">左对齐</option>
            </select>
          </div>
          <div className="dp-field">
            <label>段前间距 (pt)</label>
            <input
              className="dp-input"
              type="number"
              step="1"
              value={draft.body.spaceBeforePt}
              onChange={e => updateDraft(t => { t.body.spaceBeforePt = Number(e.target.value) })}
            />
          </div>
          <div className="dp-field">
            <label>段后间距 (pt)</label>
            <input
              className="dp-input"
              type="number"
              step="1"
              value={draft.body.spaceAfterPt}
              onChange={e => updateDraft(t => { t.body.spaceAfterPt = Number(e.target.value) })}
            />
          </div>
        </div>
      </div>

      {/* Section 3: Heading hierarchy */}
      <div className="dp-card">
        <div className="dp-card-title"><span>3. 标题层级规范</span></div>
        <div style={{ overflowX: 'auto' }}>
          <table className="dp-table">
            <thead>
              <tr>
                <th>层级</th>
                <th>编号示例</th>
                <th>字体</th>
                <th>字号(pt)</th>
                <th>加粗</th>
                <th>缩进(字)</th>
                <th>禁末标点</th>
              </tr>
            </thead>
            <tbody>
              {draft.headings.map((h, idx) => (
                <tr key={h.level}>
                  <td><strong>{h.label}</strong></td>
                  <td style={{ fontFamily: 'monospace' }}>{h.numberingHint}</td>
                  <td>
                    <input
                      className="dp-input"
                      value={h.zhFont}
                      onChange={e => updateHeading(idx, { zhFont: e.target.value })}
                    />
                  </td>
                  <td style={{ width: 72 }}>
                    <input
                      className="dp-input"
                      type="number"
                      step="0.5"
                      value={h.fontSizePt}
                      onChange={e => updateHeading(idx, { fontSizePt: Number(e.target.value) })}
                    />
                  </td>
                  <td>
                    <input
                      type="checkbox"
                      checked={h.bold}
                      onChange={e => updateHeading(idx, { bold: e.target.checked })}
                    />
                  </td>
                  <td style={{ width: 68 }}>
                    <input
                      className="dp-input"
                      type="number"
                      step="0.5"
                      value={h.firstLineChars}
                      onChange={e => updateHeading(idx, { firstLineChars: Number(e.target.value) })}
                    />
                  </td>
                  <td>
                    <input
                      type="checkbox"
                      checked={h.forbidTrailingPunctuation}
                      onChange={e => updateHeading(idx, { forbidTrailingPunctuation: e.target.checked })}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section 4: Proofreading & output switches */}
      <div className="dp-card">
        <div className="dp-card-title"><span>4. 校对清洗与输出选项</span></div>
        <div className="dp-grid-2">
          <label className="dp-row" style={{ cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={draft.rules.fixFullWidthPunctuation}
              onChange={e => updateDraft(t => { t.rules.fixFullWidthPunctuation = e.target.checked })}
            />
            <span>全半角标点自动规范</span>
          </label>
          <label className="dp-row" style={{ cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={draft.rules.cleanManualIndentSpaces}
              onChange={e => updateDraft(t => { t.rules.cleanManualIndentSpaces = e.target.checked })}
            />
            <span>清理段首手工空格与制表符</span>
          </label>
          <label className="dp-row" style={{ cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={draft.rules.removeExcessBlankParagraphs}
              onChange={e => updateDraft(t => { t.rules.removeExcessBlankParagraphs = e.target.checked })}
            />
            <span>清理连续多余空行</span>
          </label>
          <label className="dp-row" style={{ cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={draft.rules.normalizeArabicDate}
              onChange={e => updateDraft(t => { t.rules.normalizeArabicDate = e.target.checked })}
            />
            <span>成文日期转标准阿拉伯数字</span>
          </label>
          <label className="dp-row" style={{ cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={draft.rules.autoInsertPageNumbers}
              onChange={e => updateDraft(t => { t.rules.autoInsertPageNumbers = e.target.checked })}
            />
            <span>缺失页码时自动插入页脚页码</span>
          </label>
          <label className="dp-row" style={{ cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={draft.output.addFormatComments}
              onChange={e => updateDraft(t => { t.output.addFormatComments = e.target.checked })}
            />
            <span>格式修正时同步写入 Word 批注</span>
          </label>
        </div>
      </div>

      {/* Action footer */}
      <div className="dp-row" style={{ justifyContent: 'space-between', paddingBottom: 12 }}>
        <button className="dp-btn dp-btn-danger" disabled={saving} onClick={() => void handleResetOrDelete()}>
          {draft.builtin ? '重置为内置默认' : '删除此模板'}
        </button>
        <div className="dp-row">
          <button className="dp-btn" disabled={saving} onClick={() => void handleSave(false)}>
            {saving ? '保存中…' : '保存模板'}
          </button>
          {currentDocPath && onApplyToCurrentDoc && (
            <button className="dp-btn dp-btn-primary" disabled={saving} onClick={() => void handleSave(true)}>
              保存并应用到当前文档
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
