import { useMemo, useState } from 'react'
import { diffChars } from 'diff'

export type DiffViewMode = 'side-by-side' | 'inline'

export interface DiffPreviewProps {
  original: string
  suggested: string
  /** Optional live edit handler for the suggested (right) text */
  onSuggestedChange?: (nextSuggested: string) => void
  defaultMode?: DiffViewMode
  editable?: boolean
}

export function DiffPreview(props: DiffPreviewProps) {
  const [viewMode, setViewMode] = useState<DiffViewMode>(props.defaultMode ?? 'side-by-side')
  const [editing, setEditing] = useState(false)

  const { parts, removedChars, addedChars } = useMemo(() => {
    const computed = diffChars(props.original, props.suggested)
    let del = 0
    let ins = 0
    for (const p of computed) {
      if (p.removed) del += p.value.length
      else if (p.added) ins += p.value.length
    }
    return { parts: computed, removedChars: del, addedChars: ins }
  }, [props.original, props.suggested])

  const canEdit = Boolean(props.onSuggestedChange) && (props.editable ?? true)
  const hasDiff = removedChars > 0 || addedChars > 0

  return (
    <div className="wps-diff-wrap">
      <div className="wps-diff-toolbar" onClick={e => e.stopPropagation()}>
        <span className="wps-diff-stats">
          {hasDiff ? (
            <>
              <span className="wps-stat-del">删 {removedChars}</span>
              <span className="wps-stat-sep">·</span>
              <span className="wps-stat-ins">增 {addedChars}</span>
            </>
          ) : (
            <span>与原文一致</span>
          )}
        </span>
        <div className="wps-diff-controls">
          {canEdit && (
            <button
              type="button"
              className={`wps-diff-chip ${editing ? 'active' : ''}`}
              onClick={() => setEditing(v => !v)}
            >
              {editing ? '完成微调' : '实时微调'}
            </button>
          )}
          <div className="wps-diff-switch">
            <button
              type="button"
              className={viewMode === 'side-by-side' ? 'active' : ''}
              onClick={() => setViewMode('side-by-side')}
            >
              并排对照
            </button>
            <button
              type="button"
              className={viewMode === 'inline' ? 'active' : ''}
              onClick={() => setViewMode('inline')}
            >
              行内修订
            </button>
          </div>
        </div>
      </div>

      {viewMode === 'side-by-side' ? (
        <div className="wps-diff-sbs">
          <div className="wps-diff-col orig">
            <div className="wps-diff-col-hd">原文</div>
            <div className="wps-diff-col-body">
              {parts.map((part, i) => {
                if (part.added) return null
                if (part.removed) {
                  return (
                    <span key={i} className="wps-diff-del">
                      {part.value}
                    </span>
                  )
                }
                return <span key={i}>{part.value}</span>
              })}
            </div>
          </div>
          <div className="wps-diff-col next">
            <div className="wps-diff-col-hd">修改后（实时预览）</div>
            <div className="wps-diff-col-body">
              {parts.map((part, i) => {
                if (part.removed) return null
                if (part.added) {
                  return (
                    <span key={i} className="wps-diff-ins">
                      {part.value}
                    </span>
                  )
                }
                return <span key={i}>{part.value}</span>
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="wps-diff-box">
          {parts.map((part, i) => {
            if (part.removed) {
              return (
                <span key={i} className="wps-diff-del">
                  {part.value}
                </span>
              )
            }
            if (part.added) {
              return (
                <span key={i} className="wps-diff-ins">
                  {part.value}
                </span>
              )
            }
            return <span key={i}>{part.value}</span>
          })}
        </div>
      )}

      {editing && props.onSuggestedChange && (
        <div className="wps-diff-editor" onClick={e => e.stopPropagation()}>
          <div className="wps-diff-editor-label">实时修改右栏文本（上方并排预览将同步更新）：</div>
          <textarea
            className="wps-textarea"
            rows={3}
            value={props.suggested}
            onChange={e => props.onSuggestedChange?.(e.target.value)}
          />
        </div>
      )}
    </div>
  )
}
