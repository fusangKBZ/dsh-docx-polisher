import type {
  DiagnosticItem,
  DocxCommentRecord,
  FormatTemplate,
  HeadingLevelRule,
  InspectResult,
  PageSetupInfo,
  ParagraphRole,
  ParsedParagraph,
} from '../shared/types.ts'
import {
  directChildren,
  extractParagraphRevision,
  extractParagraphText,
  firstDirectChild,
  getBodyElement,
  getBodyParagraphs,
  getWAttr,
  isElement,
  loadDocx,
  localNameOf,
  readParagraphFormatting,
  twipsToMm,
  type DocxHandle,
  type XmlElement,
  type XmlNode,
} from './docx-io.ts'
import { cloneTemplate, findBuiltinTemplate, fontsMatch, PAPER_DIMENSIONS_MM } from './templates.ts'

const CHINESE_DATE_RE = /^[〇零一二三四五六七八九十]{2,4}年[一二三四五六七八九十]{1,3}月[一二三四五六七八九十]{1,3}日$/
const ARABIC_DATE_RE = /^\d{4}年\d{1,2}月\d{1,2}日$/
const ATTACHMENT_RE = /^附件[：:]/
const HALF_WIDTH_CJK_PUNCT_RE = /[\u4e00-\u9fff][,;:!?()]|[,;:!?()][\u4e00-\u9fff]/
const MANUAL_INDENT_RE = /^[\u0020\u3000\t]{2,}/
const BAD_LEVEL2_RE = /^\([一二三四五六七八九十百千]+\)/
const BAD_LEVEL3_RE = /^\d+、/
const BAD_LEVEL4_RE = /^\(\d+\)/

function getHeadingRule(template: FormatTemplate, level: 0 | 1 | 2 | 3 | 4): HeadingLevelRule | undefined {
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
  rawTexts: string[],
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

    // Check heading levels 1..4 (also detect malformed govdoc heading numbering so we can diagnose & fix it)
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

async function readPageSetup(handle: DocxHandle): Promise<PageSetupInfo> {
  const body = getBodyElement(handle.documentXml)
  const sectPr = firstDirectChild(body, 'sectPr')
  let widthMm: number | undefined
  let heightMm: number | undefined
  let marginTopMm: number | undefined
  let marginBottomMm: number | undefined
  let marginLeftMm: number | undefined
  let marginRightMm: number | undefined

  if (sectPr) {
    const pgSz = firstDirectChild(sectPr, 'pgSz')
    if (pgSz) {
      const w = Number(getWAttr(pgSz, 'w'))
      const h = Number(getWAttr(pgSz, 'h'))
      if (Number.isFinite(w) && w > 0) widthMm = twipsToMm(w)
      if (Number.isFinite(h) && h > 0) heightMm = twipsToMm(h)
    }
    const pgMar = firstDirectChild(sectPr, 'pgMar')
    if (pgMar) {
      const t = Number(getWAttr(pgMar, 'top'))
      const b = Number(getWAttr(pgMar, 'bottom'))
      const l = Number(getWAttr(pgMar, 'left'))
      const r = Number(getWAttr(pgMar, 'right'))
      if (Number.isFinite(t)) marginTopMm = twipsToMm(t)
      if (Number.isFinite(b)) marginBottomMm = twipsToMm(b)
      if (Number.isFinite(l)) marginLeftMm = twipsToMm(l)
      if (Number.isFinite(r)) marginRightMm = twipsToMm(r)
    }
  }

  // Detect footer page numbers across word/footer*.xml
  let hasFooterPageNumber = false
  const footerFiles = Object.keys(handle.zip.files).filter(k => /^word\/footer\d*\.xml$/i.test(k))
  for (const fname of footerFiles) {
    const file = handle.zip.file(fname)
    if (!file) continue
    const xml = await file.async('string')
    if (/\bPAGE\b|<w:pgNum\b/i.test(xml)) {
      hasFooterPageNumber = true
      break
    }
  }

  return {
    widthMm,
    heightMm,
    marginTopMm,
    marginBottomMm,
    marginLeftMm,
    marginRightMm,
    hasFooterPageNumber,
  }
}

function readComments(handle: DocxHandle, pEls: XmlElement[]): DocxCommentRecord[] {
  if (!handle.commentsXml?.documentElement) return []
  const commentParaMap = new Map<string, number>()
  pEls.forEach((pEl, idx) => {
    const scan = (node: XmlNode): void => {
      if (!isElement(node)) return
      const name = localNameOf(node)
      if (name === 'commentRangeStart' || name === 'commentReference') {
        const id = getWAttr(node, 'id')
        if (id && !commentParaMap.has(id)) commentParaMap.set(id, idx)
      }
      for (let c = node.firstChild; c != null; c = c.nextSibling) scan(c)
    }
    scan(pEl)
  })

  const list: DocxCommentRecord[] = []
  for (const cEl of directChildren(handle.commentsXml.documentElement, 'comment')) {
    const id = getWAttr(cEl, 'id') ?? ''
    const author = getWAttr(cEl, 'author') ?? '未知作者'
    const date = getWAttr(cEl, 'date')
    const text = directChildren(cEl, 'p')
      .map(extractParagraphText)
      .join('\n')
      .trim()
    list.push({
      id,
      author,
      date,
      text,
      paragraphIndex: commentParaMap.get(id),
    })
  }
  return list
}

function paragraphHasTrackedChanges(pEl: XmlElement): boolean {
  for (let child = pEl.firstChild; child != null; child = child.nextSibling) {
    if (!isElement(child)) continue
    const name = localNameOf(child)
    if (name === 'ins' || name === 'del') return true
  }
  return false
}

function paragraphCommentIds(pEl: XmlElement): string[] {
  const ids = new Set<string>()
  const scan = (node: XmlNode): void => {
    if (!isElement(node)) return
    const name = localNameOf(node)
    if (name === 'commentRangeStart' || name === 'commentReference') {
      const id = getWAttr(node, 'id')
      if (id) ids.add(id)
    }
    for (let c = node.firstChild; c != null; c = c.nextSibling) scan(c)
  }
  scan(pEl)
  return [...ids]
}

export async function inspectDocxHandle(
  handle: DocxHandle,
  filePath: string,
  template: FormatTemplate,
): Promise<InspectResult> {
  const page = await readPageSetup(handle)
  const pEls = getBodyParagraphs(handle.documentXml)
  const rawTexts = pEls.map(extractParagraphText)
  const roles = classifyParagraphs(rawTexts, template)
  const comments = readComments(handle, pEls)

  const paragraphs: ParsedParagraph[] = pEls.map((pEl, index) => {
    const fmt = readParagraphFormatting(pEl, handle)
    const rev = extractParagraphRevision(pEl)
    return {
      index,
      text: rawTexts[index] ?? '',
      originalText: rev.originalText,
      revisedText: rev.revisedText,
      segments: rev.segments,
      role: roles[index] ?? 'body',
      align: fmt.align,
      zhFont: fmt.zhFont,
      enFont: fmt.enFont,
      fontSizePt: fmt.fontSizePt,
      bold: fmt.bold,
      lineRule: fmt.lineRule,
      linePt: fmt.linePt,
      lineMultiple: fmt.lineMultiple,
      firstLineChars: fmt.firstLineChars,
      firstLinePt: fmt.firstLinePt,
      hasTrackedChanges: paragraphHasTrackedChanges(pEl),
      commentIds: paragraphCommentIds(pEl),
    }
  })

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

  if (template.page.pageNumberStyle !== 'none' && !page.hasFooterPageNumber) {
    addDiag({
      category: 'page-number',
      severity: 'warning',
      ruleCode: 'PAGE_NUMBER_MISSING',
      title: '缺少规范页脚页码',
      message: template.page.pageNumberStyle === 'gbt'
        ? '未检测到页脚页码（GB/T 9704 要求 4 号半角宋体阿拉伯数字，左右加一字线 — 1 —）。'
        : '未检测到文档页脚页码。',
      suggestion: '自动插入规范页脚页码域。',
      autoFixable: true,
    })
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

    // Manual leading space indent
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

    // Half-width punctuation mixed into Chinese text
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

    // Role-specific checks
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
            message: `公文/文档主标题除书名号、引号外原则上不加末尾标点。`,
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
      // Line spacing check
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
      // First-line indent check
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

  // Score calculation: start at 100, deduct weighted penalties with floor 0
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

export async function inspectDocxBuffer(
  buffer: Uint8Array | Buffer,
  filePath: string,
  template?: FormatTemplate,
): Promise<InspectResult> {
  const handle = await loadDocx(buffer)
  return inspectDocxHandle(handle, filePath, template ?? findBuiltinTemplate('gbt9704'))
}

/**
 * Extract a reusable custom FormatTemplate from an existing reference .docx file.
 */
export async function extractTemplateFromDocx(
  buffer: Uint8Array | Buffer,
  templateName: string,
): Promise<FormatTemplate> {
  const base = cloneTemplate(findBuiltinTemplate('gbt9704'))
  const handle = await loadDocx(buffer)
  const inspect = await inspectDocxHandle(handle, 'reference.docx', base)

  base.id = `custom-${Date.now()}`
  base.name = templateName.trim() || '从文档提取的自定义模板'
  base.badge = '文档提取'
  base.description = `从参考文档自动提取的版心、正文与标题规范。`
  base.builtin = false
  base.category = 'custom'

  if (inspect.page.marginTopMm !== undefined) base.page.marginTopMm = inspect.page.marginTopMm
  if (inspect.page.marginBottomMm !== undefined) base.page.marginBottomMm = inspect.page.marginBottomMm
  if (inspect.page.marginLeftMm !== undefined) base.page.marginLeftMm = inspect.page.marginLeftMm
  if (inspect.page.marginRightMm !== undefined) base.page.marginRightMm = inspect.page.marginRightMm

  const bodyParas = inspect.paragraphs.filter(p => p.role === 'body' && p.text.trim().length > 10)
  if (bodyParas.length > 0) {
    const sample = bodyParas[0]!
    if (sample.zhFont) base.body.zhFont = sample.zhFont
    if (sample.enFont) base.body.enFont = sample.enFont
    if (sample.fontSizePt) base.body.fontSizePt = sample.fontSizePt
    if (sample.lineRule === 'exact' && sample.linePt) {
      base.body.lineRule = 'exact'
      base.body.lineValue = sample.linePt
    } else if (sample.lineMultiple) {
      base.body.lineRule = 'multiple'
      base.body.lineValue = sample.lineMultiple
    }
    if (sample.firstLineChars !== undefined) base.body.firstLineChars = sample.firstLineChars
    if (sample.align === 'both' || sample.align === 'left') base.body.align = sample.align
  }

  const titlePara = inspect.paragraphs.find(p => p.role === 'title')
  const titleRule = base.headings.find(h => h.level === 0)
  if (titlePara && titleRule) {
    if (titlePara.zhFont) titleRule.zhFont = titlePara.zhFont
    if (titlePara.fontSizePt) titleRule.fontSizePt = titlePara.fontSizePt
    if (titlePara.bold !== undefined) titleRule.bold = titlePara.bold
  }

  return base
}
