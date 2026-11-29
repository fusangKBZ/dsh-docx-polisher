import type { FormatTemplate, PaperSizeId } from '../types.ts'

export const PAPER_DIMENSIONS_MM: Record<PaperSizeId, { widthMm: number; heightMm: number }> = {
  A4: { widthMm: 210, heightMm: 297 },
  B5: { widthMm: 176, heightMm: 250 },
  Letter: { widthMm: 215.9, heightMm: 279.4 },
}

/**
 * Built-in GB/T 9704-2012 (党政机关公文格式) template.
 */
export const GBT9704_TEMPLATE: FormatTemplate = {
  id: 'gbt9704',
  name: '党政公文 (GB/T 9704)',
  badge: '国标内置',
  description: 'A4 版心（上37/下35/左28/右26mm、22行×28字），2号小标宋标题，3号仿宋正文固定行距28磅，四级公文标题序数与宋体四号双面奇偶页码。',
  builtin: true,
  category: 'govdoc',
  page: {
    paperSize: 'A4',
    marginTopMm: 37,
    marginBottomMm: 35,
    marginLeftMm: 28,
    marginRightMm: 26,
    toleranceMm: 1.2,
    enableDocGrid: true,
    gridLinesPerPage: 22,
    gridCharsPerLine: 28,
    pageNumberStyle: 'gbt',
    pageNumberDuplex: true,
    pageNumberFont: '宋体',
    pageNumberSizePt: 14,
  },
  body: {
    zhFont: '仿宋_GB2312',
    enFont: 'Times New Roman',
    fontSizePt: 16,
    lineRule: 'exact',
    lineValue: 28,
    firstLineChars: 2,
    align: 'both',
    spaceBeforePt: 0,
    spaceAfterPt: 0,
  },
  salutation: {
    enabled: true,
    zhFont: '仿宋_GB2312',
    fontSizePt: 16,
    requireFullWidthColon: true,
    firstLineChars: 0,
  },
  headings: [
    {
      level: 0,
      label: '公文主标题',
      numberingHint: '无序号',
      pattern: '',
      zhFont: '方正小标宋简体',
      enFont: 'Times New Roman',
      fontSizePt: 22,
      bold: false,
      align: 'center',
      firstLineChars: 0,
      spaceBeforePt: 0,
      spaceAfterPt: 0,
      forbidTrailingPunctuation: true,
    },
    {
      level: 1,
      label: '一级标题',
      numberingHint: '一、二、',
      pattern: '^[一二三四五六七八九十百千]+、',
      zhFont: '黑体',
      enFont: 'Times New Roman',
      fontSizePt: 16,
      bold: false,
      align: 'both',
      firstLineChars: 2,
      forbidTrailingPunctuation: true,
    },
    {
      level: 2,
      label: '二级标题',
      numberingHint: '（一）（二）',
      pattern: '^（[一二三四五六七八九十百千]+）',
      zhFont: '楷体_GB2312',
      enFont: 'Times New Roman',
      fontSizePt: 16,
      bold: false,
      align: 'both',
      firstLineChars: 2,
      forbidTrailingPunctuation: false,
    },
    {
      level: 3,
      label: '三级标题',
      numberingHint: '1. 2.',
      pattern: '^\\d+\\.(?!\\d)',
      zhFont: '仿宋_GB2312',
      enFont: 'Times New Roman',
      fontSizePt: 16,
      bold: false,
      align: 'both',
      firstLineChars: 2,
      forbidTrailingPunctuation: false,
    },
    {
      level: 4,
      label: '四级标题',
      numberingHint: '（1）（2）',
      pattern: '^（\\d+）',
      zhFont: '仿宋_GB2312',
      enFont: 'Times New Roman',
      fontSizePt: 16,
      bold: false,
      align: 'both',
      firstLineChars: 2,
      forbidTrailingPunctuation: false,
    },
  ],
  rules: {
    fixFullWidthPunctuation: true,
    cleanManualIndentSpaces: true,
    removeExcessBlankParagraphs: true,
    normalizeArabicDate: true,
    checkRedLineHeader: false,
    autoInsertPageNumbers: true,
  },
  output: {
    defaultMode: 'track-changes',
    addFormatComments: true,
    authorName: 'DSH公文助手',
  },
}

/**
 * Built-in Academic Thesis / Paper template.
 */
export const ACADEMIC_TEMPLATE: FormatTemplate = {
  id: 'academic',
  name: '学术论文 / 学位论文',
  badge: '高校通用',
  description: 'A4 页面（上下25.4/左右31.7mm），小四宋体正文、Times New Roman 西文，固定行距20磅，黑体多级数字标题（1 / 1.1 / 1.1.1）。',
  builtin: true,
  category: 'academic',
  page: {
    paperSize: 'A4',
    marginTopMm: 25.4,
    marginBottomMm: 25.4,
    marginLeftMm: 31.7,
    marginRightMm: 31.7,
    toleranceMm: 1.5,
    enableDocGrid: false,
    gridLinesPerPage: 38,
    gridCharsPerLine: 38,
    pageNumberStyle: 'center',
    pageNumberDuplex: false,
    pageNumberFont: '宋体',
    pageNumberSizePt: 10.5,
  },
  body: {
    zhFont: '宋体',
    enFont: 'Times New Roman',
    fontSizePt: 12,
    lineRule: 'exact',
    lineValue: 20,
    firstLineChars: 2,
    align: 'both',
    spaceBeforePt: 0,
    spaceAfterPt: 0,
  },
  salutation: {
    enabled: false,
    zhFont: '宋体',
    fontSizePt: 12,
    requireFullWidthColon: false,
    firstLineChars: 0,
  },
  headings: [
    {
      level: 0,
      label: '论文题目',
      numberingHint: '无序号',
      pattern: '',
      zhFont: '黑体',
      enFont: 'Times New Roman',
      fontSizePt: 22,
      bold: true,
      align: 'center',
      firstLineChars: 0,
      spaceBeforePt: 12,
      spaceAfterPt: 12,
      forbidTrailingPunctuation: true,
    },
    {
      level: 1,
      label: '一级标题',
      numberingHint: '1 / 第一章',
      pattern: '^(第[一二三四五六七八九十]+章|\\d+\\s+[^\\d.])',
      zhFont: '黑体',
      enFont: 'Times New Roman',
      fontSizePt: 16,
      bold: true,
      align: 'left',
      firstLineChars: 0,
      spaceBeforePt: 12,
      spaceAfterPt: 6,
      forbidTrailingPunctuation: true,
    },
    {
      level: 2,
      label: '二级标题',
      numberingHint: '1.1',
      pattern: '^\\d+\\.\\d+(?!\\.\\d)\\s*',
      zhFont: '黑体',
      enFont: 'Times New Roman',
      fontSizePt: 14,
      bold: true,
      align: 'left',
      firstLineChars: 0,
      spaceBeforePt: 6,
      spaceAfterPt: 6,
      forbidTrailingPunctuation: true,
    },
    {
      level: 3,
      label: '三级标题',
      numberingHint: '1.1.1',
      pattern: '^\\d+\\.\\d+\\.\\d+\\s*',
      zhFont: '黑体',
      enFont: 'Times New Roman',
      fontSizePt: 12,
      bold: true,
      align: 'left',
      firstLineChars: 0,
      spaceBeforePt: 4,
      spaceAfterPt: 4,
      forbidTrailingPunctuation: true,
    },
  ],
  rules: {
    fixFullWidthPunctuation: true,
    cleanManualIndentSpaces: true,
    removeExcessBlankParagraphs: true,
    normalizeArabicDate: false,
    checkRedLineHeader: false,
    autoInsertPageNumbers: true,
  },
  output: {
    defaultMode: 'track-changes',
    addFormatComments: true,
    authorName: 'DSH论文助手',
  },
}

/**
 * Built-in Business Report / Proposal template.
 */
export const BUSINESS_TEMPLATE: FormatTemplate = {
  id: 'business',
  name: '企业报告 / 标书',
  badge: '商务预设',
  description: 'A4 25mm 均衡边距，微软雅黑标题体系 + 五号/小四清晰正文，1.5倍舒适行距，段后适度留白。',
  builtin: true,
  category: 'business',
  page: {
    paperSize: 'A4',
    marginTopMm: 25,
    marginBottomMm: 25,
    marginLeftMm: 25,
    marginRightMm: 25,
    toleranceMm: 1.5,
    enableDocGrid: false,
    gridLinesPerPage: 36,
    gridCharsPerLine: 40,
    pageNumberStyle: 'center',
    pageNumberDuplex: false,
    pageNumberFont: '宋体',
    pageNumberSizePt: 10.5,
  },
  body: {
    zhFont: '微软雅黑',
    enFont: 'Calibri',
    fontSizePt: 10.5,
    lineRule: 'multiple',
    lineValue: 1.5,
    firstLineChars: 0,
    align: 'left',
    spaceBeforePt: 0,
    spaceAfterPt: 6,
  },
  salutation: {
    enabled: false,
    zhFont: '微软雅黑',
    fontSizePt: 10.5,
    requireFullWidthColon: false,
    firstLineChars: 0,
  },
  headings: [
    {
      level: 0,
      label: '报告主标题',
      numberingHint: '无序号',
      pattern: '',
      zhFont: '微软雅黑',
      enFont: 'Calibri',
      fontSizePt: 22,
      bold: true,
      align: 'center',
      firstLineChars: 0,
      spaceBeforePt: 0,
      spaceAfterPt: 14,
      forbidTrailingPunctuation: true,
    },
    {
      level: 1,
      label: '一级标题',
      numberingHint: '一、 / 1.',
      pattern: '^([一二三四五六七八九十]+、|\\d+\\.\\s+)',
      zhFont: '微软雅黑',
      enFont: 'Calibri',
      fontSizePt: 14,
      bold: true,
      align: 'left',
      firstLineChars: 0,
      spaceBeforePt: 12,
      spaceAfterPt: 6,
      forbidTrailingPunctuation: true,
    },
    {
      level: 2,
      label: '二级标题',
      numberingHint: '（一） / 1.1',
      pattern: '^(（[一二三四五六七八九十]+）|\\d+\\.\\d+)',
      zhFont: '微软雅黑',
      enFont: 'Calibri',
      fontSizePt: 12,
      bold: true,
      align: 'left',
      firstLineChars: 0,
      spaceBeforePt: 8,
      spaceAfterPt: 4,
      forbidTrailingPunctuation: true,
    },
    {
      level: 3,
      label: '三级标题',
      numberingHint: '1） / （1）',
      pattern: '^(（\\d+）|\\d+）)',
      zhFont: '微软雅黑',
      enFont: 'Calibri',
      fontSizePt: 10.5,
      bold: true,
      align: 'left',
      firstLineChars: 0,
      spaceBeforePt: 4,
      spaceAfterPt: 2,
      forbidTrailingPunctuation: false,
    },
  ],
  rules: {
    fixFullWidthPunctuation: true,
    cleanManualIndentSpaces: true,
    removeExcessBlankParagraphs: true,
    normalizeArabicDate: false,
    checkRedLineHeader: false,
    autoInsertPageNumbers: true,
  },
  output: {
    defaultMode: 'track-changes',
    addFormatComments: true,
    authorName: 'DSH文档助手',
  },
}

export const BUILTIN_TEMPLATES: readonly FormatTemplate[] = [
  GBT9704_TEMPLATE,
  ACADEMIC_TEMPLATE,
  BUSINESS_TEMPLATE,
]

export function cloneTemplate(template: FormatTemplate): FormatTemplate {
  return JSON.parse(JSON.stringify(template)) as FormatTemplate
}

export function findBuiltinTemplate(id?: string): FormatTemplate {
  if (!id) return cloneTemplate(GBT9704_TEMPLATE)
  const found = BUILTIN_TEMPLATES.find(t => t.id === id)
  return cloneTemplate(found ?? GBT9704_TEMPLATE)
}

/** Font equivalence groups (GB2312 / FangSong / KaiTi / SimHei / FZXBSJ variants on Windows/macOS). */
const FONT_ALIASES: Record<string, readonly string[]> = {
  '仿宋_gb2312': ['仿宋_gb2312', '仿宋', 'fangsong', 'fangsong_gb2312', 'stfangsong', '华文仿宋'],
  '楷体_gb2312': ['楷体_gb2312', '楷体', 'kaiti', 'kaiti_gb2312', 'stkaiti', '华文楷体'],
  '方正小标宋简体': ['方正小标宋简体', 'fzxbsjw--gb1-0', '方正小标宋_gbk', '小标宋体', 'fzxbsk--gbk1-0'],
  '黑体': ['黑体', 'simhei', 'heiti sc', 'stheiti', '思源黑体'],
  '宋体': ['宋体', 'simsun', 'nsimsun', 'songti sc', 'stsong'],
  '微软雅黑': ['微软雅黑', 'microsoft yahei', 'microsoft yahei ui'],
  'times new roman': ['times new roman', 'times'],
}

export function fontsMatch(actual: string | undefined, expected: string): boolean {
  if (!actual) return false
  const normActual = actual.trim().toLowerCase()
  const normExpected = expected.trim().toLowerCase()
  if (normActual === normExpected) return true
  for (const group of Object.values(FONT_ALIASES)) {
    if (group.includes(normExpected) && group.includes(normActual)) {
      return true
    }
  }
  return false
}
