import type {
  DiagnosticItem,
  DocumentSnapshot,
  FormatTemplate,
  HeadingLevelRule,
  InspectResult,
  ParagraphRole,
  ParsedParagraph,
} from '../types.ts'
import { fontsMatch, PAPER_DIMENSIONS_MM } from '../ooxml/templates.ts'

export const CHINESE_DATE_RE = /^[〇零一二三四五六七八九十]{2,4}年[一二三四五六七八九十]{1,3}月[一二三四五六七八九十]{1,3}日$/
export const ARABIC_DATE_RE = /^\d{4}年\d{1,2}月\d{1,2}日$/
export const ATTACHMENT_RE = /^附件[：:]/
export const HALF_WIDTH_CJK_PUNCT_RE = /[\u4e00-\u9fff][,;:!?()]|[,;:!?()][\u4e00-\u9fff]/
export const MANUAL_INDENT_RE = /^[\u0020\u3000\t]{2,}/
export const BAD_LEVEL2_RE = /^\([一二三四五六七八九十百千]+\)/
export const BAD_LEVEL3_RE = /^\d+、/
export const BAD_LEVEL4_RE = /^\(\d+\)/

export function getHeadingRule(template: FormatTemplate, level: 0 | 1 | 2 | 3 | 4): HeadingLevelRule | undefined {
  return template.headings.find(h => h.level === level)
}

function matchesHeadingPattern(text: string, rule: HeadingLevelRule | undefined): boolean {
  if (!rule || !rule.pattern) return false
  try {
    return new RegExp(rule.pattern).test(text)
  } catch {
    return false
  }
}

export function classifyParagraphs(
  rawTexts: readonly string[],
  template: FormatTemplate,
): ParagraphRole[] {
  const roles: ParagraphRole[] = rawTexts.map(() => 'body')
  let titleIdx = -1

  // First non-empty short paragraph is usually document title
  for (let i = 0; i < rawTexts.length; i++) {
    const trimmed = (rawTexts[i] ?? '').trim()
    if (trimmed === '') {
      roles[i] = 'blank'
      continue
    }
    if (titleIdx === -1 && trimmed.length <= 80 && !trimmed.endsWith('：') && !trimmed.endsWith(':')) {
      roles[i] = 'title'
      titleIdx = i
      break
    }
    break
  }

  for (let i = 0; i < rawTexts.length; i++) {
    const raw = rawTexts[i] ?? ''
    const trimmed = raw.trim()
    if (trimmed === '') {
      roles[i] = 'blank'
      continue
    }
    if (i === titleIdx) continue

    // Salutation directly follows title (skipping blank lines)
    if (
      template.salutation.enabled &&
      titleIdx >= 0 &&
      i > titleIdx &&
      i <= titleIdx + 3 &&
      roles.slice(titleIdx + 1, i).every(r => r === 'blank') &&
      trimmed.length <= 60 &&
      (trimmed.endsWith('：') || trimmed.endsWith(':'))
    ) {
      roles[i] = 'salutation'
      continue
    }

    if (ATTACHMENT_RE.test(trimmed)) {
      roles[i] = 'attachment'
      continue
    }

    if (CHINESE_DATE_RE.test(trimmed) || ARABIC_DATE_RE.test(trimmed)) {
      roles[i] = 'date'
      continue
    }

    const h1 = getHeadingRule(template, 1)
    const h2 = getHeadingRule(template, 2)
    const h3 = getHeadingRule(template, 3)
    const h4 = getHeadingRule(template, 4)

    if (matchesHeadingPattern(trimmed, h1)) {
      roles[i] = 'heading1'
      continue
    }
    if (matchesHeadingPattern(trimmed, h2) || (template.category === 'govdoc' && BAD_LEVEL2_RE.test(trimmed))) {
      roles[i] = 'heading2'
      continue
    }
    if (matchesHeadingPattern(trimmed, h3) || (template.category === 'govdoc' && BAD_LEVEL3_RE.test(trimmed))) {
      roles[i] = 'heading3'
      continue
    }
    if (matchesHeadingPattern(trimmed, h4) || (template.category === 'govdoc' && BAD_LEVEL4_RE.test(trimmed))) {
      roles[i] = 'heading4'
      continue
    }

    roles[i] = 'body'
  }

  // Detect signing authority right above date
  for (let i = 1; i < roles.length; i++) {
    if (roles[i] === 'date' && roles[i - 1] === 'body') {
      const prev = (rawTexts[i - 1] ?? '').trim()
      if (prev.length > 0 && prev.length <= 36 && !/[。！？；]$/.test(prev)) {
        roles[i - 1] = 'signature'
      }
    }
  }

  return roles
}

const CN_DIGITS: Record<string, string> = {
  '〇': '0',
  '零': '0',
  '一': '1',
  '二': '2',
  '三': '3',
  '四': '4',
  '五': '5',
  '六': '6',
  '七': '7',
  '八': '8',
  '九': '9',
}

function parseCnNumber(token: string): number {
  if (token === '十') return 10
  if (token.startsWith('十')) return 10 + Number(CN_DIGITS[token.slice(1)] ?? '0')
  if (token.endsWith('十')) return Number(CN_DIGITS[token.slice(0, -1)] ?? '0') * 10
  if (token.includes('十')) {
    const [tens, ones] = token.split('十')
    return Number(CN_DIGITS[tens ?? ''] ?? '0') * 10 + Number(CN_DIGITS[ones ?? ''] ?? '0')
  }
  return Number([...token].map(ch => CN_DIGITS[ch] ?? ch).join(''))
}

export function convertChineseDateToArabic(text: string): string {
  const m = /^([〇零一二三四五六七八九]{4})年([一二三四五六七八九十]{1,3})月([一二三四五六七八九十]{1,3})日$/.exec(
    text.trim(),
  )
  if (!m) return text
  const year = [...m[1]!].map(ch => CN_DIGITS[ch] ?? ch).join('')
  const month = parseCnNumber(m[2]!)
  const day = parseCnNumber(m[3]!)
  if (!Number.isFinite(month) || !Number.isFinite(day)) return text
  return `${year}年${month}月${day}日`
}

export function fixCjkPunctuation(text: string): string {
  return text
    .replace(/\(([\u4e00-\u9fff\d]+)\)/g, '（$1）')
    .replace(/([\u4e00-\u9fff）》」”]),/g, '$1，')
    .replace(/,([\u4e00-\u9fff（《「“])/g, '，$1')
    .replace(/([\u4e00-\u9fff）》」”]);/g, '$1；')
    .replace(/;([\u4e00-\u9fff（《「“])/g, '；$1')
    .replace(/([\u4e00-\u9fff）》」”]):/g, '$1：')
    .replace(/([\u4e00-\u9fff）》」”])!/g, '$1！')
    .replace(/([\u4e00-\u9fff）》」”])\?/g, '$1？')
}

/**
 * Pure text normalization helper shared between OOXML fixer and WPS native formatter.
 */
export function normalizeParagraphTextForTemplate(
  rawText: string,
  role: ParagraphRole,
  template: FormatTemplate,
  opts?: {
    fixSpacing?: boolean
    fixPunctuation?: boolean
    fixDate?: boolean
    fixHeading?: boolean
    fixTitle?: boolean
    fixSalutation?: boolean
  },
): string {
  const fixSpacing = opts?.fixSpacing ?? true
  const fixPunctuation = opts?.fixPunctuation ?? true
  const fixDate = opts?.fixDate ?? true
  const fixHeading = opts?.fixHeading ?? true
  const fixTitle = opts?.fixTitle ?? true
  const fixSalutation = opts?.fixSalutation ?? true

  let next = rawText

  if (fixSpacing && template.rules.cleanManualIndentSpaces) {
    next = next.replace(/^[\u0020\u3000\t]+/, '')
  }

  if (fixPunctuation && template.rules.fixFullWidthPunctuation) {
    next = fixCjkPunctuation(next)
  }

  if (role === 'title' && fixTitle) {
    const rule = getHeadingRule(template, 0)
    if (rule?.forbidTrailingPunctuation) {
      next = next.replace(/[。，、；：！？.,;:!?]+$/, '')
    }
  }

  if (role === 'salutation' && fixSalutation && template.salutation.enabled && template.salutation.requireFullWidthColon) {
    next = next.replace(/:$/, '：')
  }

  if (
    fixHeading &&
    (role === 'heading1' || role === 'heading2' || role === 'heading3' || role === 'heading4')
  ) {
    const level = Number(role.slice('heading'.length)) as 1 | 2 | 3 | 4
    const rule = getHeadingRule(template, level)
    if (template.category === 'govdoc') {
      if (level === 2) next = next.replace(/^\(([一二三四五六七八九十百千]+)\)/, '（$1）')
      if (level === 3) next = next.replace(/^(\d+)、/, '$1.')
      if (level === 4) next = next.replace(/^\((\d+)\)/, '（$1）')
    }
    if (rule?.forbidTrailingPunctuation) {
      next = next.replace(/[。；，、.]+$/, '')
    }
  }

  if (role === 'date' && fixDate && template.rules.normalizeArabicDate) {
    next = convertChineseDateToArabic(next)
  }

  return next
}

/**
 * Pure in-memory document inspector shared by OOXML (.docx) and live WPS document snapshots.
 */
export function inspectDocumentSnapshot(
  snapshot: DocumentSnapshot,
  template: FormatTemplate,
): InspectResult {
  const { page, filePath } = snapshot
  const comments = snapshot.comments ?? []
  const roles = classifyParagraphs(snapshot.paragraphs.map(p => p.text), template)
  const paragraphs: ParsedParagraph[] = snapshot.paragraphs.map((p, idx) => ({
    ...p,
    index: idx,
    role: roles[idx] ?? p.role ?? 'body',
  }))

  const diagnostics: DiagnosticItem[] = []
  let diagSeq = 1
  const addDiag = (item: Omit<DiagnosticItem, 'id'>): void => {
    diagnostics.push({ id: `diag-${diagSeq++}`, ...item })
  }

  // 1. Page size & margins
  const expectedPaper = PAPER_DIMENSIONS_MM[template.page.paperSize]
  const tol = template.page.toleranceMm
  if (
    page.widthMm === undefined ||
    page.heightMm === undefined ||
    Math.abs(page.widthMm - expectedPaper.widthMm) > 2 ||
    Math.abs(page.heightMm - expectedPaper.heightMm) > 2
  ) {
    addDiag({
      category: 'page',
      severity: 'error',
      ruleCode: 'PAGE_SIZE',
      title: `纸张规格非 ${template.page.paperSize}`,
      message: `当前页面尺寸为 ${page.widthMm ?? '未设置'}×${page.heightMm ?? '未设置'}mm，规范要求 ${template.page.paperSize}（${expectedPaper.widthMm}×${expectedPaper.heightMm}mm）。`,
      suggestion: `将页面尺寸统一修正为 ${template.page.paperSize}。`,
      autoFixable: true,
    })
  }

  const marginChecks: Array<[string, number | undefined, number]> = [
    ['上边距', page.marginTopMm, template.page.marginTopMm],
    ['下边距', page.marginBottomMm, template.page.marginBottomMm],
    ['左边距', page.marginLeftMm, template.page.marginLeftMm],
    ['右边距', page.marginRightMm, template.page.marginRightMm],
  ]
  const badMargins = marginChecks.filter(([, actual, exp]) => actual === undefined || Math.abs(actual - exp) > tol)
  if (badMargins.length > 0) {
    addDiag({
      category: 'page',
      severity: 'error',
      ruleCode: 'PAGE_MARGINS',
      title: '页边距不符合模板版心规范',
      message: badMargins
        .map(([label, actual, exp]) => `${label} ${actual ?? '未设置'}mm（应为 ${exp}mm）`)
        .join('；'),
      suggestion: `统一设置页边距为上 ${template.page.marginTopMm} / 下 ${template.page.marginBottomMm} / 左 ${template.page.marginLeftMm} / 右 ${template.page.marginRightMm} mm。`,
      autoFixable: true,
    })
  }

  if (template.page.pageNumberStyle !== 'none') {
    const isGbt = template.page.pageNumberStyle === 'gbt'
    const expectedDuplex = template.page.pageNumberDuplex ?? isGbt
    const expectedFont = template.page.pageNumberFont ?? (isGbt ? '宋体' : undefined)
    const expectedSize = template.page.pageNumberSizePt ?? (isGbt ? 14 : undefined)

    if (!page.hasFooterPageNumber) {
      addDiag({
        category: 'page-number',
        severity: 'warning',
        ruleCode: 'PAGE_NUMBER_MISSING',
        title: '缺少规范页脚页码',
        message: isGbt
          ? `未检测到页脚页码（规范要求 ${expectedFont ?? '宋体'} ${expectedSize ?? 14}pt 四号字，${expectedDuplex ? '双面打印奇右偶左空一字，' : ''}左右加一字线 — 1 —）。`
          : '未检测到文档页脚页码。',
        suggestion: '一键排版自动生成规范页脚页码域。',
        autoFixable: true,
      })
    } else {
      if (page.pageNumberDuplicate) {
        addDiag({
          category: 'page-number',
          severity: 'error',
          ruleCode: 'PAGE_NUMBER_DUPLICATE',
          title: '页脚存在重复页码',
          message: `检测到页脚包含多处页码对象（共 ${page.pageNumberCount ?? 2} 处），可能导致页码重叠或错位。`,
          suggestion: '一键排版会自动清理旧页码与浮动页码框，再重新写入唯一规范页码。',
          autoFixable: true,
        })
      }
      const badFont = Boolean(expectedFont && page.pageNumberFont && !fontsMatch(page.pageNumberFont, expectedFont))
      const badSize = Boolean(
        expectedSize !== undefined &&
        page.pageNumberSizePt !== undefined &&
        Math.abs(page.pageNumberSizePt - expectedSize) > 0.5,
      )
      if (badFont || badSize) {
        addDiag({
          category: 'page-number',
          severity: 'warning',
          ruleCode: 'PAGE_NUMBER_FORMAT',
          title: '页码字体或字号不规范',
          message: `当前页码为「${page.pageNumberFont ?? '默认'} ${page.pageNumberSizePt ?? '默认'}pt」，规范要求「${expectedFont ?? '宋体'} ${expectedSize ?? 14}pt（四号）」。`,
          suggestion: `统一将页码字体设为${expectedFont ?? '宋体'}、字号设为 ${expectedSize ?? 14}pt。`,
          autoFixable: true,
        })
      }
      if (expectedDuplex && page.pageNumberDuplex === false) {
        addDiag({
          category: 'page-number',
          severity: 'warning',
          ruleCode: 'PAGE_NUMBER_DUPLEX',
          title: '页码未开启双面打印（奇偶页不同）',
          message: '公文规范要求双面打印版式：奇数页页码居右空一字，偶数页页码居左空一字。',
          suggestion: '一键排版将自动开启奇偶页不同并设置双面页码版式。',
          autoFixable: true,
        })
      }
    }
  }

  // 2. Paragraph-by-paragraph checks
  let consecutiveBlanks = 0
  for (const para of paragraphs) {
    const trimmed = para.text.trim()
    const excerpt = trimmed.slice(0, 32)

    if (para.role === 'blank') {
      consecutiveBlanks++
      if (template.rules.removeExcessBlankParagraphs && consecutiveBlanks >= 2) {
        addDiag({
          category: 'spacing',
          severity: 'info',
          ruleCode: 'EXCESS_BLANK_LINE',
          title: '存在连续多余空行',
          message: `第 ${para.index + 1} 段为连续空段落。`,
          suggestion: '清理多余空段落以保持版面紧凑。',
          paragraphIndex: para.index,
          autoFixable: true,
        })
      }
      continue
    }
    consecutiveBlanks = 0

    if (template.rules.cleanManualIndentSpaces && MANUAL_INDENT_RE.test(para.text)) {
      addDiag({
        category: 'spacing',
        severity: 'warning',
        ruleCode: 'MANUAL_INDENT_SPACES',
        title: '使用手工空格代替首行缩进',
        message: `第 ${para.index + 1} 段开头含多余空格/制表符。`,
        suggestion: '清除段首手工空格，改为标准段落首行缩进属性。',
        paragraphIndex: para.index,
        excerpt,
        autoFixable: true,
      })
    }

    if (template.rules.fixFullWidthPunctuation && HALF_WIDTH_CJK_PUNCT_RE.test(trimmed)) {
      addDiag({
        category: 'punctuation',
        severity: 'warning',
        ruleCode: 'HALF_WIDTH_PUNCTUATION',
        title: '中文语境混用半角标点',
        message: `第 ${para.index + 1} 段包含紧邻中文的半角标点（如 , ; : ! ? ()）。`,
        suggestion: '自动转换为全角中文标点。',
        paragraphIndex: para.index,
        excerpt,
        autoFixable: true,
      })
    }

    if (para.role === 'title') {
      const rule = getHeadingRule(template, 0)
      if (rule) {
        if (!fontsMatch(para.zhFont, rule.zhFont)) {
          addDiag({
            category: 'title',
            severity: 'error',
            ruleCode: 'TITLE_FONT',
            title: '主标题字体不规范',
            message: `当前字体为「${para.zhFont ?? '默认'}」，规范要求「${rule.zhFont}」。`,
            suggestion: `将主标题字体设为 ${rule.zhFont}。`,
            paragraphIndex: para.index,
            excerpt,
            autoFixable: true,
          })
        }
        if (para.fontSizePt === undefined || Math.abs(para.fontSizePt - rule.fontSizePt) > 0.5) {
          addDiag({
            category: 'title',
            severity: 'error',
            ruleCode: 'TITLE_SIZE',
            title: '主标题字号不规范',
            message: `当前字号为 ${para.fontSizePt ?? '默认'}pt，规范要求 ${rule.fontSizePt}pt。`,
            suggestion: `将主标题字号调整为 ${rule.fontSizePt}pt。`,
            paragraphIndex: para.index,
            excerpt,
            autoFixable: true,
          })
        }
        if (para.align !== rule.align) {
          addDiag({
            category: 'title',
            severity: 'error',
            ruleCode: 'TITLE_ALIGN',
            title: '主标题对齐方式不规范',
            message: `当前对齐为「${para.align ?? '默认'}」，规范要求「${rule.align === 'center' ? '居中' : rule.align}」。`,
            suggestion: '将主标题设为居中排列。',
            paragraphIndex: para.index,
            excerpt,
            autoFixable: true,
          })
        }
        if (rule.forbidTrailingPunctuation && /[。，、；：！？.,;:!?]$/.test(trimmed)) {
          addDiag({
            category: 'title',
            severity: 'warning',
            ruleCode: 'TITLE_TRAILING_PUNCT',
            title: '主标题末尾包含标点符号',
            message: '公文/文档主标题除书名号、引号外原则上不加末尾标点。',
            suggestion: '移除标题末尾多余标点。',
            paragraphIndex: para.index,
            excerpt,
            autoFixable: true,
          })
        }
      }
      continue
    }

    if (para.role === 'salutation' && template.salutation.enabled) {
      if (template.salutation.requireFullWidthColon && trimmed.endsWith(':')) {
        addDiag({
          category: 'salutation',
          severity: 'warning',
          ruleCode: 'SALUTATION_COLON',
          title: '主送机关末尾使用了半角冒号',
          message: '主送机关末尾应使用全角冒号「：」。',
          suggestion: '替换为全角冒号。',
          paragraphIndex: para.index,
          excerpt,
          autoFixable: true,
        })
      }
      if ((para.firstLineChars ?? 0) > 0.2 || (para.firstLinePt ?? 0) > 4) {
        addDiag({
          category: 'salutation',
          severity: 'warning',
          ruleCode: 'SALUTATION_INDENT',
          title: '主送机关未顶格书写',
          message: '规范要求主送机关编排于标题下空一行位置，居左顶格。',
          suggestion: '清除主送机关首行缩进。',
          paragraphIndex: para.index,
          excerpt,
          autoFixable: true,
        })
      }
      continue
    }

    if (para.role === 'heading1' || para.role === 'heading2' || para.role === 'heading3' || para.role === 'heading4') {
      const level = Number(para.role.slice('heading'.length)) as 1 | 2 | 3 | 4
      const rule = getHeadingRule(template, level)
      if (template.category === 'govdoc') {
        if (level === 2 && BAD_LEVEL2_RE.test(trimmed)) {
          addDiag({
            category: 'heading',
            severity: 'error',
            ruleCode: 'HEADING_L2_BRACKET',
            title: '二级标题使用了半角括号',
            message: `第 ${para.index + 1} 段二级标题应使用全角括号「（一）」。`,
            suggestion: '自动修正为全角中文括号。',
            paragraphIndex: para.index,
            excerpt,
            autoFixable: true,
          })
        }
        if (level === 3 && BAD_LEVEL3_RE.test(trimmed)) {
          addDiag({
            category: 'heading',
            severity: 'error',
            ruleCode: 'HEADING_L3_DOT',
            title: '三级标题序数误用顿号',
            message: `第 ${para.index + 1} 段三级标题应使用阿拉伯数字加下脚点「1.」，不能用「1、」。`,
            suggestion: '将「1、」自动修正为「1.」。',
            paragraphIndex: para.index,
            excerpt,
            autoFixable: true,
          })
        }
        if (level === 4 && BAD_LEVEL4_RE.test(trimmed)) {
          addDiag({
            category: 'heading',
            severity: 'error',
            ruleCode: 'HEADING_L4_BRACKET',
            title: '四级标题使用了半角括号',
            message: `第 ${para.index + 1} 段四级标题应使用全角括号「（1）」。`,
            suggestion: '自动修正为全角括号。',
            paragraphIndex: para.index,
            excerpt,
            autoFixable: true,
          })
        }
      }
      if (rule) {
        if (!fontsMatch(para.zhFont, rule.zhFont)) {
          addDiag({
            category: 'heading',
            severity: 'error',
            ruleCode: `HEADING_L${level}_FONT`,
            title: `${rule.label}字体不规范`,
            message: `第 ${para.index + 1} 段字体为「${para.zhFont ?? '默认'}」，规范要求「${rule.zhFont}」。`,
            suggestion: `统一设为 ${rule.zhFont}。`,
            paragraphIndex: para.index,
            excerpt,
            autoFixable: true,
          })
        }
        if (para.fontSizePt === undefined || Math.abs(para.fontSizePt - rule.fontSizePt) > 0.5) {
          addDiag({
            category: 'heading',
            severity: 'error',
            ruleCode: `HEADING_L${level}_SIZE`,
            title: `${rule.label}字号不规范`,
            message: `第 ${para.index + 1} 段字号为 ${para.fontSizePt ?? '默认'}pt，规范要求 ${rule.fontSizePt}pt。`,
            suggestion: `调整字号为 ${rule.fontSizePt}pt。`,
            paragraphIndex: para.index,
            excerpt,
            autoFixable: true,
          })
        }
        if (rule.forbidTrailingPunctuation && /[。；，、.]$/.test(trimmed)) {
          addDiag({
            category: 'heading',
            severity: 'warning',
            ruleCode: `HEADING_L${level}_PUNCT`,
            title: `${rule.label}句末误加标点`,
            message: `独立成行的${rule.label}末尾不应加句号或顿号。`,
            suggestion: '移除标题末尾标点。',
            paragraphIndex: para.index,
            excerpt,
            autoFixable: true,
          })
        }
      }
      continue
    }

    if (para.role === 'date') {
      if (template.rules.normalizeArabicDate && CHINESE_DATE_RE.test(trimmed)) {
        addDiag({
          category: 'date',
          severity: 'error',
          ruleCode: 'DATE_ARABIC_REQUIRED',
          title: '成文日期应使用阿拉伯数字',
          message: `GB/T 9704 规定成文日期用阿拉伯数字将年、月、日标全（如 2026年11月29日），当前为「${trimmed}」。`,
          suggestion: '自动转换为标准阿拉伯数字成文日期。',
          paragraphIndex: para.index,
          excerpt,
          autoFixable: true,
        })
      }
      continue
    }

    if (para.role === 'body') {
      if (!fontsMatch(para.zhFont, template.body.zhFont)) {
        addDiag({
          category: 'body',
          severity: 'error',
          ruleCode: 'BODY_FONT',
          title: '正文字体不规范',
          message: `第 ${para.index + 1} 段正文字体为「${para.zhFont ?? '默认'}」，规范要求「${template.body.zhFont}」。`,
          suggestion: `统一设为 ${template.body.zhFont}（西文/数字 ${template.body.enFont}）。`,
          paragraphIndex: para.index,
          excerpt,
          autoFixable: true,
        })
      }
      if (para.fontSizePt === undefined || Math.abs(para.fontSizePt - template.body.fontSizePt) > 0.5) {
        addDiag({
          category: 'body',
          severity: 'error',
          ruleCode: 'BODY_SIZE',
          title: '正文字号不规范',
          message: `第 ${para.index + 1} 段字号为 ${para.fontSizePt ?? '默认'}pt，规范要求 ${template.body.fontSizePt}pt。`,
          suggestion: `统一调整为 ${template.body.fontSizePt}pt。`,
          paragraphIndex: para.index,
          excerpt,
          autoFixable: true,
        })
      }
      if (template.body.lineRule === 'exact') {
        if (
          para.lineRule !== 'exact' ||
          para.linePt === undefined ||
          Math.abs(para.linePt - template.body.lineValue) > 1.5
        ) {
          addDiag({
            category: 'body',
            severity: 'warning',
            ruleCode: 'BODY_LINE_SPACING',
            title: '正文行距不符合规范',
            message: `第 ${para.index + 1} 段行距非固定值 ${template.body.lineValue} 磅（当前：${para.linePt ? `${para.linePt}pt` : para.lineMultiple ? `${para.lineMultiple}倍` : '默认'}）。`,
            suggestion: `设为固定值 ${template.body.lineValue} 磅。`,
            paragraphIndex: para.index,
            excerpt,
            autoFixable: true,
          })
        }
      }
      if (template.body.firstLineChars > 0) {
        const expectedPt = template.body.firstLineChars * template.body.fontSizePt
        const hasCharIndent =
          para.firstLineChars !== undefined && Math.abs(para.firstLineChars - template.body.firstLineChars) <= 0.3
        const hasPtIndent =
          para.firstLinePt !== undefined && Math.abs(para.firstLinePt - expectedPt) <= 6
        if (!hasCharIndent && !hasPtIndent) {
          addDiag({
            category: 'body',
            severity: 'warning',
            ruleCode: 'BODY_INDENT',
            title: '正文首行缩进不规范',
            message: `第 ${para.index + 1} 段未设置标准首行缩进 ${template.body.firstLineChars} 字符。`,
            suggestion: `设置首行缩进 ${template.body.firstLineChars} 字符。`,
            paragraphIndex: para.index,
            excerpt,
            autoFixable: true,
          })
        }
      }
    }
  }

  const errorCount = diagnostics.filter(d => d.severity === 'error').length
  const warningCount = diagnostics.filter(d => d.severity === 'warning').length
  const infoCount = diagnostics.filter(d => d.severity === 'info').length
  const autoFixableCount = diagnostics.filter(d => d.autoFixable).length

  const penalty = Math.min(100, errorCount * 6 + warningCount * 2.5 + infoCount * 1)
  const score = Math.max(0, Math.round(100 - penalty))

  return {
    filePath,
    templateId: template.id,
    templateName: template.name,
    score,
    page,
    paragraphs,
    comments,
    diagnostics,
    summary: {
      totalParagraphs: paragraphs.filter(p => p.role !== 'blank').length,
      errorCount,
      warningCount,
      infoCount,
      autoFixableCount,
    },
  }
}
