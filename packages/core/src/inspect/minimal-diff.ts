import { diffChars } from 'diff'

export interface MinimalDiffHunk {
  /** 0-based start offset in oldText */
  oldStart: number
  /** 0-based exclusive end offset in oldText */
  oldEnd: number
  /** Original substring being replaced (empty for pure insertion) */
  oldText: string
  /** Replacement substring (empty for pure deletion) */
  newText: string
}

const HARD_BREAK_GAP_RE = /[。！？；\r\n]/

/**
 * Compute minimal, non-overlapping character/phrase diff hunks between `oldText` and `newText`.
 * Adjacent hunks separated only by a tiny non-breaking island (default <= 1 char) are coalesced
 * so Track Changes stay clean and readable without fragmenting individual words, while leaving
 * untouched text completely intact (preserving mixed run formatting like bold lead-ins).
 */
export function computeMinimalDiffHunks(
  oldText: string,
  newText: string,
  options?: { mergeGapChars?: number },
): MinimalDiffHunk[] {
  if (oldText === newText) return []

  const mergeGapChars = options?.mergeGapChars ?? 1
  const parts = diffChars(oldText, newText)
  const raw: MinimalDiffHunk[] = []

  let oldPos = 0
  let cur: MinimalDiffHunk | null = null

  const flush = (): void => {
    if (cur && cur.oldText !== cur.newText) {
      raw.push(cur)
    }
    cur = null
  }

  for (const part of parts) {
    if (!part.value) continue
    if (part.removed) {
      if (!cur) {
        cur = { oldStart: oldPos, oldEnd: oldPos, oldText: '', newText: '' }
      }
      cur.oldText += part.value
      cur.oldEnd += part.value.length
      oldPos += part.value.length
    } else if (part.added) {
      if (!cur) {
        cur = { oldStart: oldPos, oldEnd: oldPos, oldText: '', newText: '' }
      }
      cur.newText += part.value
    } else {
      flush()
      oldPos += part.value.length
    }
  }
  flush()

  if (raw.length <= 1 || mergeGapChars <= 0) {
    return raw
  }

  const merged: MinimalDiffHunk[] = [raw[0]!]
  for (let i = 1; i < raw.length; i++) {
    const prev = merged[merged.length - 1]!
    const next = raw[i]!
    const gapText = oldText.slice(prev.oldEnd, next.oldStart)
    if (gapText.length <= mergeGapChars && !HARD_BREAK_GAP_RE.test(gapText)) {
      prev.oldText += gapText + next.oldText
      prev.newText += gapText + next.newText
      prev.oldEnd = next.oldEnd
    } else {
      merged.push(next)
    }
  }

  return merged
}
