import { diffChars } from 'diff'

export function DiffPreview(props: { original: string; suggested: string }) {
  const parts = diffChars(props.original, props.suggested)
  return (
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
  )
}
