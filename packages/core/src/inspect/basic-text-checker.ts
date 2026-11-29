import type { BasicTextIssue, BasicTextIssueKind, ParsedParagraph } from '../types.ts'
import { fixCjkPunctuation, HALF_WIDTH_CJK_PUNCT_RE } from './snapshot-inspector.ts'

interface TypoRule {
  wrong: string
  correct: string
  note?: string
}

/**
 * High-precision Chinese & govdoc typo dictionary (zero-false-positive fixed expressions).
 */
const COMMON_TYPO_RULES: readonly TypoRule[] = [
  { wrong: '再接再励', correct: '再接再厉', note: '固定成语应为“厉”（磨砺）' },
  { wrong: '一如即往', correct: '一如既往', note: '固定成语应为“既往”' },
  { wrong: '迫不急待', correct: '迫不及待', note: '固定成语应为“不及”' },
  { wrong: '既使', correct: '即使', note: '表假设连词应为“即使”' },
  { wrong: '即然', correct: '既然', note: '表因果连词应为“既然”' },
  { wrong: '因该', correct: '应该', note: '形近/同音错别字' },
  { wrong: '必需要', correct: '必须要', note: '副词应为“必须”' },
  { wrong: '必须品', correct: '必需品', note: '名词搭配应为“必需品”' },
  { wrong: '融汇贯通', correct: '融会贯通', note: '固定成语应为“融会”' },
  { wrong: '贯彻落时', correct: '贯彻落实', note: '同音错别字，应为“落实”' },
  { wrong: '按步就班', correct: '按部就班', note: '固定成语应为“部”' },
  { wrong: '不记其数', correct: '不计其数', note: '固定成语应为“计”' },
  { wrong: '德高望众', correct: '德高望重', note: '固定成语应为“重”' },
  { wrong: '发扬广大', correct: '发扬光大', note: '固定成语应为“光大”' },
  { wrong: '精兵减政', correct: '精兵简政', note: '固定成语应为“简政”' },
  { wrong: '力行节约', correct: '厉行节约', note: '公文规范表述为“厉行节约”' },
  { wrong: '美轮美焕', correct: '美轮美奂', note: '固定成语应为“奂”' },
  { wrong: '墨守陈规', correct: '墨守成规', note: '固定成语应为“成规”' },
  { wrong: '名符其实', correct: '名副其实', note: '固定成语应为“副”' },
  { wrong: '实事求事', correct: '实事求是', note: '固定成语应为“是”' },
  { wrong: '谈笑风声', correct: '谈笑风生', note: '固定成语应为“生”' },
  { wrong: '委屈求全', correct: '委曲求全', note: '固定成语应为“曲”' },
  { wrong: '无精打彩', correct: '无精打采', note: '固定成语应为“采”' },
  { wrong: '循序渐近', correct: '循序渐进', note: '固定成语应为“进”' },
  { wrong: '一愁莫展', correct: '一筹莫展', note: '固定成语应为“筹”' },
  { wrong: '真知卓见', correct: '真知灼见', note: '固定成语应为“灼”' },
  { wrong: '针贬时弊', correct: '针砭时弊', note: '固定成语应为“砭”' },
  { wrong: '责无旁代', correct: '责无旁贷', note: '固定成语应为“贷”' },
  { wrong: '出奇致胜', correct: '出奇制胜', note: '固定成语应为“制”' },
  { wrong: '一脉相成', correct: '一脉相承', note: '固定成语应为“承”' },
  { wrong: '倍受关注', correct: '备受关注', note: '规范词形为“备受”' },
  { wrong: '倍受鼓舞', correct: '备受鼓舞', note: '规范词形为“备受”' },
  { wrong: '布署', correct: '部署', note: '公文规范词形为“部署”' },
  { wrong: '做为', correct: '作为', note: '介词/动词应为“作为”' },
  { wrong: '份内', correct: '分内', note: '规范词形为“分内”' },
  { wrong: '合谐', correct: '和谐', note: '同音错别字，应为“和谐”' },
  { wrong: '松驰', correct: '松弛', note: '形近错别字，应为“松弛”' },
  { wrong: '震憾', correct: '震撼', note: '形近错别字，应为“震撼”' },
  { wrong: '宣泻', correct: '宣泄', note: '规范词形为“宣泄”' },
  { wrong: '装璜', correct: '装潢', note: '规范词形为“装潢”' },
  { wrong: '以致于', correct: '以至于', note: '规范连词为“以至于”或“以致”' },
  { wrong: '渡假', correct: '度假', note: '规范词形为“度假”' },
  { wrong: '帐号', correct: '账号', note: '现代汉语规范词形为“账号”' },
  { wrong: '帐目', correct: '账目', note: '现代汉语规范词形为“账目”' },
  { wrong: '决对', correct: '绝对', note: '同音错别字，应为“绝对”' },
  { wrong: '报歉', correct: '抱歉', note: '同音错别字，应为“抱歉”' },
  { wrong: '既时', correct: '即时', note: '形近错别字，应为“即时”' },
]

const FUNCTION_DUP_RE = /(的的|了了|是是|在在|被被|已已|并并|且且|将将|对对(?=于)|关于关于|进行进行|进一步进一步|认真认真|切实切实)/g
const REPEAT_PUNCT_RE = /([，。、；：！？])\1+/g

const PAIRED_MARKS: ReadonlyArray<{ open: string; close: string; label: string }> = [
  { open: '（', close: '）', label: '全角括号（ ）' },
  { open: '“', close: '”', label: '全角双引号“ ”' },
  { open: '《', close: '》', label: '书名号《 》' },
  { open: '【', close: '】', label: '方头括号【 】' },
]

export interface BasicTextCheckResult {
  issues: BasicTextIssue[]
  checkedParagraphs: number
  counts: Record<BasicTextIssueKind, number>
}

/**
 * Zero-API local fast checker for common typos, duplicated words, repeated punctuation,
 * unmatched brackets/quotes, and half-width punctuation in Chinese context.
 */
export function checkBasicTextIssues(paragraphs: readonly ParsedParagraph[]): BasicTextCheckResult {
  const issues: BasicTextIssue[] = []
  let seq = 1
  let checkedParagraphs = 0

  for (const para of paragraphs) {
    if (para.role === 'blank') continue
    const text = para.text ?? ''
    if (!text.trim()) continue
    checkedParagraphs++

    // 1. Dictionary typos
    for (const rule of COMMON_TYPO_RULES) {
      if (!text.includes(rule.wrong)) continue
      const suggestedText = text.split(rule.wrong).join(rule.correct)
      issues.push({
        id: `local-typo-${seq++}`,
        paragraphIndex: para.index,
        kind: 'typo',
        source: 'local',
        targetSpan: rule.wrong,
        suggestedSpan: rule.correct,
        originalText: text,
        suggestedText,
        reason: `疑似错别字：「${rule.wrong}」→「${rule.correct}」${rule.note ? `（${rule.note}）` : ''}`,
      })
    }

    // 2. Duplicated function words / phrases
    FUNCTION_DUP_RE.lastIndex = 0
    const dupSeen = new Set<string>()
    let m: RegExpExecArray | null
    while ((m = FUNCTION_DUP_RE.exec(text)) !== null) {
      const token = m[1]!
      if (dupSeen.has(token)) continue
      dupSeen.add(token)
      const half = token.slice(0, token.length / 2)
      const suggestedText = text.replace(token, half)
      issues.push({
        id: `local-dup-${seq++}`,
        paragraphIndex: para.index,
        kind: 'duplication',
        source: 'local',
        targetSpan: token,
        suggestedSpan: half,
        originalText: text,
        suggestedText,
        reason: `疑似多字重复：「${token}」建议精简为「${half}」`,
      })
    }

    // 3. Repeated punctuation (e.g. "，，", "。。")
    REPEAT_PUNCT_RE.lastIndex = 0
    const repeatPunct = REPEAT_PUNCT_RE.exec(text)
    if (repeatPunct) {
      const fixed = text.replace(REPEAT_PUNCT_RE, '$1')
      issues.push({
        id: `local-rpunct-${seq++}`,
        paragraphIndex: para.index,
        kind: 'punctuation',
        source: 'local',
        targetSpan: repeatPunct[0],
        suggestedSpan: repeatPunct[1],
        originalText: text,
        suggestedText: fixed,
        reason: `存在连续重复标点「${repeatPunct[0]}」，建议保留单个「${repeatPunct[1]}」`,
      })
    }

    // 4. Half-width punctuation adjacent to CJK
    if (HALF_WIDTH_CJK_PUNCT_RE.test(text)) {
      const fixed = fixCjkPunctuation(text)
      if (fixed !== text) {
        issues.push({
          id: `local-hwpunct-${seq++}`,
          paragraphIndex: para.index,
          kind: 'punctuation',
          source: 'local',
          originalText: text,
          suggestedText: fixed,
          reason: '中文语境混用了半角标点（如 , ; : ! ? ()），建议统一为全角中文标点',
        })
      }
    }

    // 5. Unmatched paired marks
    for (const pair of PAIRED_MARKS) {
      let openCount = 0
      let closeCount = 0
      for (const ch of text) {
        if (ch === pair.open) openCount++
        else if (ch === pair.close) closeCount++
      }
      if (openCount !== closeCount) {
        issues.push({
          id: `local-pair-${seq++}`,
          paragraphIndex: para.index,
          kind: 'punctuation',
          source: 'local',
          originalText: text,
          suggestedText: text,
          reason: `${pair.label}不成对（左 ${openCount} 个，右 ${closeCount} 个），请人工核对补齐或删去多余符号`,
          commentOnly: true,
        })
      }
    }
  }

  const counts: Record<BasicTextIssueKind, number> = {
    typo: 0,
    grammar: 0,
    punctuation: 0,
    duplication: 0,
  }
  for (const item of issues) {
    counts[item.kind]++
  }

  return { issues, checkedParagraphs, counts }
}
