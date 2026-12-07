import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { GBT9704_TEMPLATE, inspectDocumentSnapshot } from '@docx-polisher/core'
import {
  createBrowserTemplateRegistry,
  exportConfigBundle,
  importConfigBundle,
  loadWpsSettings,
  saveWpsSettings,
  type KeyValueStore,
} from '../src/settings-store.ts'
import { MockWpsDocumentBridge } from '../src/wps-mock.ts'
import { OnAddinLoad } from '../src/ribbon.ts'
import { RealWpsDocumentBridge, type WpsApplication } from '../src/wps-bridge.ts'

function createMemoryStorage(): KeyValueStore {
  const map = new Map<string, string>()
  return {
    getItem: k => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v)
    },
  }
}

describe('WPS Add-in bridge, settings & offline static build', () => {
  it('inspects and fixes a document via MockWpsDocumentBridge raising GB/T 9704 score', () => {
    const bridge = new MockWpsDocumentBridge()
    const beforeSnap = bridge.readSnapshot(GBT9704_TEMPLATE)
    const beforeInspect = inspectDocumentSnapshot(beforeSnap, GBT9704_TEMPLATE)
    expect(beforeInspect.score).toBeLessThan(70)
    expect(beforeInspect.summary.errorCount).toBeGreaterThan(0)

    const fixOut = bridge.applyFormatTemplate(GBT9704_TEMPLATE, {
      addFormatComments: true,
      authorName: '审校测试员',
    })
    expect(fixOut.pageUpdated).toBe(true)
    expect(fixOut.paragraphsUpdated).toBeGreaterThan(3)
    expect(fixOut.textsNormalized).toBeGreaterThan(0)
    expect(fixOut.commentsAdded).toBe(1)

    const afterSnap = bridge.readSnapshot(GBT9704_TEMPLATE)
    const afterInspect = inspectDocumentSnapshot(afterSnap, GBT9704_TEMPLATE)
    expect(afterInspect.score).toBeGreaterThanOrEqual(95)
    expect(afterInspect.summary.errorCount).toBe(0)
    expect(afterInspect.paragraphs[0]!.text).not.toMatch(/。$/)
    expect(afterInspect.paragraphs[7]!.text).toBe('2026年11月29日')
  })

  it('applies selection and paragraph edits with track-changes, comments, and navigation', () => {
    const bridge = new MockWpsDocumentBridge()
    bridge.navigateToParagraph(2)
    expect(bridge.lastNavigatedParagraph).toBe(2)

    const res = bridge.applyEdit({
      target: 'paragraph',
      paragraphIndex: 2,
      targetSpan: '把咱们的公文写好',
      suggestedText: '提升公文拟制质量',
      reason: '去除口语化表述',
      action: 'track-changes',
      authorName: '公文审校',
    })
    expect(res.applied).toBe(true)
    const snap = bridge.readSnapshot(GBT9704_TEMPLATE)
    expect(snap.paragraphs[2]!.text).toContain('提升公文拟制质量')
    expect(snap.paragraphs[2]!.hasTrackedChanges).toBe(true)
    expect(snap.comments?.length).toBe(1)
  })

  it('persists settings and custom templates without leaking API key on export', async () => {
    const store = createMemoryStorage()
    const initial = loadWpsSettings(store)
    saveWpsSettings({ ...initial, apiKey: 'sk-secret-123', model: 'deepseek-chat', authorName: '张科长' }, store)

    const reg = createBrowserTemplateRegistry(store)
    await reg.save({ ...GBT9704_TEMPLATE, id: 'custom-dept', name: '局机关模板', builtin: false, category: 'custom' })

    const exported = await exportConfigBundle(store)
    expect(exported).not.toContain('sk-secret-123')
    expect(exported).toContain('局机关模板')

    const store2 = createMemoryStorage()
    saveWpsSettings({ ...loadWpsSettings(store2), apiKey: 'sk-existing-local' }, store2)
    const imported = await importConfigBundle(exported, store2)
    expect(imported.authorName).toBe('张科长')
    // Preserves existing local API key when imported bundle has redacted blank key
    expect(imported.apiKey).toBe('sk-existing-local')

    const reg2 = createBrowserTemplateRegistry(store2)
    const list = await reg2.list()
    expect(list.templates.some(t => t.id === 'custom-dept')).toBe(true)
  })

  it('verifies built dist/ contains offline WPS add-in files with zero external CDN links (when built)', () => {
    const distDir = resolve(process.cwd(), 'dist')
    if (!existsSync(distDir)) return

    expect(existsSync(resolve(distDir, 'index.html'))).toBe(true)
    expect(existsSync(resolve(distDir, 'taskpane.html'))).toBe(true)
    expect(existsSync(resolve(distDir, 'ribbon.xml'))).toBe(true)
    expect(existsSync(resolve(distDir, 'publish.xml'))).toBe(true)
    expect(existsSync(resolve(distDir, 'publish-intranet.xml'))).toBe(true)

    const ribbonXml = readFileSync(resolve(distDir, 'ribbon.xml'), 'utf8')
    expect(ribbonXml).toContain('onLoad="OnAddinLoad"')
    expect(ribbonXml).toContain('docxPolisherTab')
    expect(ribbonXml).toContain('btnTypoCheck')
    expect(ribbonXml).toContain('btnTitlePolish')
    expect(ribbonXml).toContain('btnRewrite')
    expect(ribbonXml).toContain('btnExpand')
    // All ribbon buttons share uniform size="large" so no two-row height mismatch occurs
    expect(ribbonXml).not.toContain('size="normal"')

    for (const icon of ['pane.svg', 'typo.svg', 'title-polish.svg', 'polish.svg', 'rewrite.svg', 'expand.svg', 'proofread.svg', 'verify.svg', 'review.svg', 'inspect.svg', 'format.svg', 'settings.svg']) {
      expect(existsSync(resolve(distDir, 'icons', icon))).toBe(true)
    }

    const taskpaneHtml = readFileSync(resolve(distDir, 'taskpane.html'), 'utf8')
    expect(taskpaneHtml).not.toMatch(/https?:\/\/(cdn\.|fonts\.googleapis|unpkg\.com|jsdelivr)/i)
  })

  it('applies minimal localized Track Changes in RealWpsDocumentBridge without propagating leading bold to body text', () => {
    // Simulate a mixed-format paragraph: bold lead-in "1. 强化资金保障。" + normal body prose
    const leadIn = '1. 强化资金保障。'
    const body = '我市高度重视机构培育，提供了有力的科技支撑，余下6家实施精细管理。'
    const full = leadIn + body
    const chars = Array.from(full).map((ch, idx) => ({
      ch,
      bold: idx < leadIn.length ? -1 : 0,
      deleted: false,
      inserted: false,
    }))
    const editOps: Array<{ start: number; end: number; kind: 'delete' | 'replace'; text: string }> = []
    const commentAnchors: Array<{ start: number; end: number; text: string }> = []

    const makeRange = (start: number, end: number) => ({
      get Start() {
        return start
      },
      get End() {
        return end
      },
      get Text() {
        return chars.slice(start, end).map(c => c.ch).join('')
      },
      set Text(newVal: string) {
        editOps.push({ start, end, kind: 'replace', text: newVal })
        const inheritBold = chars[start]?.bold ?? (start > 0 ? chars[start - 1]!.bold : 0)
        // Simulate Word/WPS behavior when TrackRevisions=true: old chars marked deleted, new chars inserted with inheritBold
        const inserted = Array.from(newVal).map(ch => ({ ch, bold: inheritBold, deleted: false, inserted: true }))
        for (let i = start; i < end; i++) chars[i]!.deleted = true
        chars.splice(end, 0, ...inserted)
      },
      Delete() {
        editOps.push({ start, end, kind: 'delete', text: '' })
        for (let i = start; i < end; i++) chars[i]!.deleted = true
      },
      Font: {
        get Bold() {
          const slice = chars.slice(start, Math.max(start + 1, end))
          if (slice.length === 0) return 0
          const first = slice[0]!.bold
          return slice.every(c => c.bold === first) ? first : 9999999
        },
        set Bold(v: number) {
          for (let i = start; i < end && i < chars.length; i++) {
            chars[i]!.bold = v
          }
        },
      },
      ParagraphFormat: {},
      Select: () => {},
    })

    const fakeApp = {
      ActiveDocument: {
        Name: 'mixed-bold.docx',
        FullName: 'C:\\docs\\mixed-bold.docx',
        TrackRevisions: false,
        PageSetup: { PageWidth: 595, PageHeight: 842, TopMargin: 72, BottomMargin: 72, LeftMargin: 72, RightMargin: 72 },
        Paragraphs: {
          Count: 2,
          Item: (i: number) =>
            i === 1
              ? { Range: { ...makeRange(0, full.length), get Text() { return full + '\r' }, get End() { return full.length + 1 } }, Format: {} }
              : { Range: { Start: full.length + 1, End: full.length + 10, Text: '2. 第二段。\r', Font: {}, ParagraphFormat: {}, Select: () => {} }, Format: {} },
        },
        Comments: {
          Count: 0,
          Item: () => ({}),
          Add: (r: { Start: number; End: number }, text: string) => {
            commentAnchors.push({ start: r.Start, end: r.End, text })
          },
        },
        Range: (s = 0, e = chars.length) => makeRange(s, e),
      },
      Selection: {
        Text: full + '\r2. 第二段。',
        Range: { Start: 0, End: full.length + 8, Text: full + '\r2. 第二段。' },
      },
    } as unknown as WpsApplication

    const bridge = new RealWpsDocumentBridge(() => fakeApp)

    // 1. Multi-paragraph selection captures both paragraphs
    const sel = bridge.getSelection()
    expect(sel.selectedParagraphs?.map(p => p.index)).toEqual([0, 1])

    // 2. Apply Track Changes edit changing only 2 small phrases inside the body
    const suggested = leadIn + '我市高度重视机构培育，提供了有力科技支撑，其余6家实施精细管理。'
    const res = bridge.applyEdit({
      target: 'paragraph',
      paragraphIndex: 0,
      originalText: full,
      suggestedText: suggested,
      reason: '删去多余“的”字并将“余下”改为“其余”',
      action: 'track-changes',
    })
    expect(res.applied).toBe(true)

    // Only 2 tiny localized hunks touched — NEVER a full-paragraph wipe!
    expect(editOps).toHaveLength(2)
    expect(editOps.every(op => op.start >= leadIn.length)).toBe(true)

    // Bold lead-in stays 100% bold, and ALL body prose (including newly inserted "其余") stays non-bold!
    const visibleChars = chars.filter(c => !c.deleted)
    expect(visibleChars.map(c => c.ch).join('')).toBe(suggested)
    expect(visibleChars.slice(0, leadIn.length).every(c => c.bold === -1)).toBe(true)
    expect(visibleChars.slice(leadIn.length).every(c => c.bold === 0)).toBe(true)

    // Comment anchored tightly to the first modified phrase instead of the whole paragraph
    expect(commentAnchors).toHaveLength(1)
    expect(commentAnchors[0]!.start).toBeGreaterThan(leadIn.length)
  })

  it('clears pre-existing page numbers/shapes in RealWpsDocumentBridge and writes duplex Songti 14pt without duplication', () => {
    type FakeField = {
      Type: number
      Code: { Text: string; Font: Record<string, unknown> }
      Result: { Text: string; Font: Record<string, unknown> }
      Delete: () => void
      Update: () => void
    }

    const makeFooter = (initialHasLegacyField: boolean, initialHasLegacyShape: boolean) => {
      const fields: FakeField[] = []
      const pageNumbers: Array<{ Delete: () => void }> = []
      const shapes: Array<{
        TextFrame: { TextRange: { Text: string; Font: Record<string, unknown>; Fields: { Count: number; Item: (i: number) => FakeField } } }
        Delete: () => void
      }> = []
      const rangeFont: Record<string, unknown> = { NameFarEast: 'Calibri', NameAscii: 'Calibri', Size: 10.5, Bold: 0 }
      const rangePf: Record<string, unknown> = { Alignment: 1, CharacterUnitLeftIndent: 0, CharacterUnitRightIndent: 0 }
      let text = ''
      let lastFieldAddArgs: unknown[] | undefined

      const makeField = (type: number, extraText?: string): FakeField => {
        const f: FakeField = {
          Type: type,
          Code: { Text: extraText ? `PAGE ${extraText}` : 'PAGE', Font: { ...rangeFont } },
          Result: { Text: '1', Font: { ...rangeFont } },
          Delete: () => {
            const idx = fields.indexOf(f)
            if (idx >= 0) fields.splice(idx, 1)
          },
          Update: () => {},
        }
        return f
      }

      if (initialHasLegacyField) {
        fields.push(makeField(33))
        text = '1'
      }
      if (initialHasLegacyShape) {
        const shapeField = makeField(33)
        const s = {
          TextFrame: {
            TextRange: {
              Text: '1',
              Font: { NameFarEast: 'Calibri', Size: 9 },
              Fields: { Count: 1, Item: () => shapeField },
            },
          },
          Delete: () => {
            const idx = shapes.indexOf(s)
            if (idx >= 0) shapes.splice(idx, 1)
          },
        }
        shapes.push(s)
      }

      const rangeObj = {
        get Text() {
          return text
        },
        set Text(v: string) {
          text = v
          if (v === '') fields.length = 0
        },
        Start: 0,
        End: 0,
        Font: rangeFont,
        ParagraphFormat: rangePf,
        Collapse: () => {},
        InsertBefore: (prefix: string) => {
          text = prefix + text
        },
        InsertAfter: (suffix: string) => {
          text = text + suffix
        },
        Select: () => {},
        Fields: {
          get Count() {
            return fields.length
          },
          Item: (i: number) => fields[i - 1]!,
          Add: (_r: unknown, type: number, extraText?: string) => {
            lastFieldAddArgs = [type, extraText]
            const f = makeField(type, extraText)
            fields.push(f)
            text = '1'
            return f
          },
          Update: () => {},
        },
      }

      return {
        footer: {
          LinkToPrevious: false,
          Range: rangeObj,
          PageNumbers: {
            get Count() {
              return pageNumbers.length
            },
            Item: (i: number) => pageNumbers[i - 1]!,
            Add: () => {
              const pn = {
                Delete: () => {
                  const idx = pageNumbers.indexOf(pn)
                  if (idx >= 0) pageNumbers.splice(idx, 1)
                },
              }
              pageNumbers.push(pn)
            },
          },
          Shapes: {
            get Count() {
              return shapes.length
            },
            Item: (i: number) => shapes[i - 1]!,
          },
        },
        getState: () => ({
          text,
          fieldCount: fields.length,
          shapeCount: shapes.length,
          pnCount: pageNumbers.length,
          font: rangeFont,
          pf: rangePf,
          lastFieldAddArgs,
        }),
      }
    }

    const primary = makeFooter(true, true) // Pre-existing PAGE field + legacy floating shape textbox!
    const firstPage = makeFooter(false, true)
    const even = makeFooter(false, false)

    const pageSetup: Record<string, unknown> = {
      PageWidth: 595.3,
      PageHeight: 841.9,
      TopMargin: 72,
      BottomMargin: 72,
      LeftMargin: 90,
      RightMargin: 90,
      OddAndEvenPagesHeaderFooter: 0,
      DifferentFirstPageHeaderFooter: -1,
    }

    const fakeApp = {
      ScreenUpdating: true,
      ActiveDocument: {
        Name: 'legacy-pn.docx',
        FullName: 'C:\\docs\\legacy-pn.docx',
        TrackRevisions: false,
        PageSetup: pageSetup,
        Paragraphs: { Count: 0, Item: () => { throw new Error('no paras') } },
        Comments: { Count: 0, Item: () => ({}), Add: () => {} },
        Sections: {
          Count: 1,
          Item: () => ({
            PageSetup: pageSetup,
            Footers: {
              Item: (idx: number) => (idx === 1 ? primary.footer : idx === 2 ? firstPage.footer : even.footer),
            },
          }),
        },
        Range: () => ({ Text: '', Start: 0, End: 0, Font: {}, ParagraphFormat: {}, Select: () => {} }),
      },
    } as unknown as WpsApplication

    const bridge = new RealWpsDocumentBridge(() => fakeApp)

    // Before fix: detects duplicate page numbers, wrong font/size, non-duplex
    const beforeSnap = bridge.readSnapshot(GBT9704_TEMPLATE)
    expect(beforeSnap.page.hasFooterPageNumber).toBe(true)
    expect(beforeSnap.page.pageNumberDuplicate).toBe(true)
    expect(beforeSnap.page.pageNumberDuplex).toBe(false)
    const beforeInspect = inspectDocumentSnapshot(beforeSnap, GBT9704_TEMPLATE)
    expect(beforeInspect.diagnostics.some(d => d.ruleCode === 'PAGE_NUMBER_DUPLICATE')).toBe(true)
    expect(beforeInspect.diagnostics.some(d => d.ruleCode === 'PAGE_NUMBER_DUPLEX')).toBe(true)

    // Apply fix
    const res = bridge.applyFormatTemplate(GBT9704_TEMPLATE, { categories: ['page-number'] })
    expect(res.footerInserted).toBe(true)
    expect(pageSetup.OddAndEvenPagesHeaderFooter).toBe(-1)
    expect(pageSetup.DifferentFirstPageHeaderFooter).toBe(0)

    const oddState = primary.getState()
    const evenState = even.getState()
    const firstState = firstPage.getState()

    // Old floating shapes wiped, single PAGE field added with empty text (no "{ PAGE PAGE }")
    expect(oddState.shapeCount).toBe(0)
    expect(oddState.pnCount).toBe(0)
    expect(oddState.fieldCount).toBe(1)
    expect(oddState.lastFieldAddArgs).toEqual([33, ''])
    expect(oddState.text).toBe('— 1 —')
    expect(oddState.font.NameFarEast).toBe('宋体')
    expect(oddState.font.NameAscii).toBe('宋体')
    expect(oddState.font.Size).toBe(14)
    expect(oddState.pf.Alignment).toBe(2) // right
    expect(oddState.pf.CharacterUnitRightIndent).toBe(1)

    expect(evenState.fieldCount).toBe(1)
    expect(evenState.text).toBe('— 1 —')
    expect(evenState.font.NameFarEast).toBe('宋体')
    expect(evenState.font.Size).toBe(14)
    expect(evenState.pf.Alignment).toBe(0) // left
    expect(evenState.pf.CharacterUnitLeftIndent).toBe(1)

    // Stale first-page shape also cleared
    expect(firstState.shapeCount).toBe(0)

    // After fix: re-inspecting reports zero page-number diagnostics
    const afterSnap = bridge.readSnapshot(GBT9704_TEMPLATE)
    expect(afterSnap.page.pageNumberDuplicate).toBe(false)
    expect(afterSnap.page.pageNumberDuplex).toBe(true)
    expect(afterSnap.page.pageNumberFont).toBe('宋体')
    expect(afterSnap.page.pageNumberSizePt).toBe(14)
    const afterInspect = inspectDocumentSnapshot(afterSnap, GBT9704_TEMPLATE)
    expect(afterInspect.diagnostics.filter(d => d.category === 'page-number')).toHaveLength(0)

    // Idempotency: running applyFormatTemplate a second time still yields exactly 1 field per footer
    bridge.applyFormatTemplate(GBT9704_TEMPLATE, { categories: ['page-number'] })
    expect(primary.getState().fieldCount).toBe(1)
    expect(even.getState().fieldCount).toBe(1)
  })

  it('sanitizes multi-paragraph WPS selections and writes reverse-order minimal Track Changes per paragraph', () => {
    const p1Lead = '1. 基线治理。'
    const p1Body = '每类基线标明维护者、当前版本和生效状态。'
    const p2Text = '项目入口只给出摘要与权威路径；详细规范按任务加载。'
    const rawDoc = `${p1Lead}${p1Body}\r${p2Text}\r`
    const p1FullLen = p1Lead.length + p1Body.length
    const p2Start = p1FullLen + 1

    const chars = Array.from(rawDoc).map((ch, idx) => ({
      ch,
      bold: idx < p1Lead.length ? -1 : 0,
      deleted: false,
    }))
    const comments: Array<{ start: number; end: number; text: string }> = []

    const makeRange = (start: number, end: number) => ({
      get Start() {
        return start
      },
      get End() {
        return end
      },
      get Text() {
        return chars.slice(start, end).map(c => c.ch).join('')
      },
      set Text(newVal: string) {
        const inheritBold = chars[start]?.bold ?? (start > 0 ? chars[start - 1]!.bold : 0)
        for (let i = start; i < end; i++) chars[i]!.deleted = true
        const inserted = Array.from(newVal).map(ch => ({ ch, bold: inheritBold, deleted: false }))
        chars.splice(end, 0, ...inserted)
      },
      Delete() {
        for (let i = start; i < end; i++) chars[i]!.deleted = true
      },
      Font: {
        get Bold() {
          const slice = chars.slice(start, Math.max(start + 1, end))
          if (slice.length === 0) return 0
          const first = slice[0]!.bold
          return slice.every(c => c.bold === first) ? first : 9999999
        },
        set Bold(v: number) {
          for (let i = start; i < end && i < chars.length; i++) chars[i]!.bold = v
        },
      },
      ParagraphFormat: {},
      Select: () => {},
    })

    const fakeApp = {
      ActiveDocument: {
        Name: 'governance.docx',
        FullName: 'C:\\docs\\governance.docx',
        TrackRevisions: false,
        PageSetup: { PageWidth: 595, PageHeight: 842, TopMargin: 72, BottomMargin: 72, LeftMargin: 72, RightMargin: 72 },
        Paragraphs: {
          Count: 2,
          Item: (i: number) =>
            i === 1
              ? { Range: makeRange(0, p1FullLen + 1), Format: {} }
              : { Range: makeRange(p2Start, rawDoc.length), Format: {} },
        },
        Comments: {
          Count: 0,
          Item: () => ({}),
          Add: (r: { Start: number; End: number }, text: string) => {
            comments.push({ start: r.Start, end: r.End, text })
          },
        },
        Range: (s = 0, e = chars.length) => makeRange(s, e),
      },
      Selection: {
        Text: `${p1Body}\r\x07${p2Text}\r`,
        Range: { Start: p1Lead.length, End: rawDoc.length - 1, Text: `${p1Body}\r\x07${p2Text}\r` },
      },
    } as unknown as WpsApplication

    const bridge = new RealWpsDocumentBridge(() => fakeApp)

    // 1. Selection text normalized (\r\x07 -> \n, trailing \r stripped) with exact paragraph span
    const sel = bridge.getSelection()
    expect(sel.text).toBe(`${p1Body}\n${p2Text}`)
    expect(sel.paragraphIndex).toBe(0)
    expect(sel.endParagraphIndex).toBe(1)
    expect(sel.documentFullName).toBe('C:\\docs\\governance.docx')

    // 2. Multi-paragraph applyEdit applies reverse-order minimal diff preserving bold lead-in on paragraph 1
    const editRes = bridge.applyEdit({
      target: 'paragraph',
      paragraphIndex: 0,
      endParagraphIndex: 1,
      paragraphMatches: [
        { paragraphIndex: 0, matchedSpan: p1Body },
        { paragraphIndex: 1, matchedSpan: p2Text },
      ],
      suggestedText: '每类基线须标明维护者、现行版本及生效状态。\n项目入口仅呈现摘要与权威路径，详细规范按任务加载。',
      reason: '统一公文与规范表述',
      action: 'track-changes',
    })

    expect(editRes.applied).toBe(true)
    expect(editRes.message).toContain('跨 2 段')
    const visible = chars.filter(c => !c.deleted)
    expect(visible.map(c => c.ch).join('')).toBe(
      `${p1Lead}每类基线须标明维护者、现行版本及生效状态。\r项目入口仅呈现摘要与权威路径，详细规范按任务加载。\r`,
    )
    // Leading bold subheading untouched and still bold; edited body stays non-bold
    expect(visible.slice(0, p1Lead.length).every(c => c.bold === -1)).toBe(true)
    expect(visible.slice(p1Lead.length).every(c => c.bold === 0)).toBe(true)
    expect(comments).toHaveLength(1)
  })

  it('OnAddinLoad does not throw when window.wps.ribbonUI is a non-configurable native host property', () => {
    const prevWindow = (globalThis as Record<string, unknown>).window
    const host: Record<string, unknown> = {}
    Object.defineProperty(host, 'ribbonUI', {
      configurable: false,
      enumerable: true,
      get: () => undefined,
      set: () => {
        throw new TypeError('Cannot redefine property: ribbonUI')
      },
    })
    ;(globalThis as Record<string, unknown>).window = { wps: host }
    try {
      expect(() => OnAddinLoad({ InvalidateControl: () => {} })).not.toThrow()
      expect(OnAddinLoad({ InvalidateControl: () => {} })).toBe(true)
    } finally {
      if (prevWindow === undefined) {
        delete (globalThis as Record<string, unknown>).window
      } else {
        ;(globalThis as Record<string, unknown>).window = prevWindow
      }
    }
  })

  it('converts \\n and literal \\\\n into native WPS paragraph breaks (\\r) when expanding a single paragraph', () => {
    const initial = '加快推进数据共享工作。\r'
    const chars = Array.from(initial).map(ch => ({ ch, deleted: false }))
    const makeRange = (start: number, end: number) => ({
      get Start() {
        return start
      },
      get End() {
        return end
      },
      get Text() {
        return chars.slice(start, end).map(c => c.ch).join('')
      },
      set Text(newVal: string) {
        for (let i = start; i < end; i++) chars[i]!.deleted = true
        chars.splice(end, 0, ...Array.from(newVal).map(ch => ({ ch, deleted: false })))
      },
      Delete() {
        for (let i = start; i < end; i++) chars[i]!.deleted = true
      },
      Font: { Bold: 0 },
      ParagraphFormat: {},
      Select: () => {},
    })

    const fakeApp = {
      ActiveDocument: {
        Name: 'expand.docx',
        FullName: 'C:\\docs\\expand.docx',
        TrackRevisions: false,
        PageSetup: { PageWidth: 595, PageHeight: 842, TopMargin: 72, BottomMargin: 72, LeftMargin: 72, RightMargin: 72 },
        Paragraphs: {
          Count: 1,
          Item: () => ({ Range: makeRange(0, initial.length), Format: {} }),
        },
        Comments: { Count: 0, Item: () => ({}), Add: () => {} },
        Range: (s = 0, e = chars.length) => makeRange(s, e),
      },
    } as unknown as WpsApplication

    const bridge = new RealWpsDocumentBridge(() => fakeApp)
    const out = bridge.applyEdit({
      target: 'paragraph',
      paragraphIndex: 0,
      originalText: '加快推进数据共享工作。',
      suggestedText: '加快推进数据共享工作。\\n一是完善数据目录。\n二是健全协同机制。',
      action: 'replace',
    })
    expect(out.applied).toBe(true)
    const visible = chars.filter(c => !c.deleted).map(c => c.ch).join('')
    expect(visible).toBe('加快推进数据共享工作。\r一是完善数据目录。\r二是健全协同机制。\r')
    expect(visible).not.toContain('\\n')
    expect(visible).not.toContain('\n')
  })

  it('navigates reliably by activating window, falling back to 1-arg ScrollIntoView, syncing Selection.SetRange, and recovering drifted paragraphs', () => {
    const pTexts = [
      '第一段：背景说明。\r',
      '新增段落：插入内容导致后续段落顺延。\r',
      '第二段：存在错别字“按装”需要修正。\r',
    ]
    let offset = 0
    const paraMeta = pTexts.map(t => {
      const start = offset
      offset += t.length
      return { text: t, start, end: offset }
    })

    const calls: string[] = []
    let selectedSpan: [number, number] | null = null
    let setRangeArgs: [number, number] | null = null
    let scrolledRange: [number, number] | null = null

    const makeRange = (start: number, end: number, text?: string) => ({
      Start: start,
      End: end,
      Text: text ?? pTexts.join('').slice(start, end),
      Font: {},
      ParagraphFormat: {},
      Select() {
        calls.push('Select')
        selectedSpan = [start, end]
      },
    })

    const fakeApp = {
      ActiveDocument: {
        Name: 'nav.docx',
        FullName: 'C:\\docs\\nav.docx',
        TrackRevisions: false,
        PageSetup: { PageWidth: 595, PageHeight: 842, TopMargin: 72, BottomMargin: 72, LeftMargin: 72, RightMargin: 72 },
        Activate() {
          calls.push('doc.Activate')
        },
        ActiveWindow: {
          Activate() {
            calls.push('doc.ActiveWindow.Activate')
          },
          ScrollIntoView(r: { Start: number; End: number }, start?: boolean) {
            // Simulate WPS build where 2-arg ScrollIntoView throws and only 1-arg works
            if (arguments.length > 1 && start !== undefined) {
              throw new Error('Invalid number of parameters')
            }
            calls.push('doc.ActiveWindow.ScrollIntoView(1-arg)')
            scrolledRange = [r.Start, r.End]
          },
        },
        Paragraphs: {
          Count: paraMeta.length,
          Item: (i: number) => {
            const m = paraMeta[i - 1]!
            return { Range: makeRange(m.start, m.end, m.text), Format: {} }
          },
        },
        Comments: { Count: 0, Item: () => ({}), Add: () => {} },
        Range: (s = 0, e = offset) => makeRange(s, e),
      },
      Selection: {
        SetRange(s: number, e: number) {
          calls.push('Selection.SetRange')
          setRangeArgs = [s, e]
        },
      },
      ScreenRefresh() {
        calls.push('ScreenRefresh')
      },
    } as unknown as WpsApplication

    const bridge = new RealWpsDocumentBridge(() => fakeApp)
    // Pass old index 1 (drifted after insertion) + target span "按装" which now lives in paragraph index 2
    bridge.navigateToParagraph(1, '按装')

    const p2 = paraMeta[2]!
    const spanOffset = p2.text.indexOf('按装')
    const expectedStart = p2.start + spanOffset
    const expectedEnd = expectedStart + 2

    expect(calls).toContain('doc.Activate')
    expect(calls).toContain('doc.ActiveWindow.Activate')
    expect(calls).toContain('Select')
    expect(calls).toContain('Selection.SetRange')
    expect(calls).toContain('doc.ActiveWindow.ScrollIntoView(1-arg)')
    expect(calls).toContain('ScreenRefresh')
    expect(selectedSpan).toEqual([expectedStart, expectedEnd])
    expect(setRangeArgs).toEqual([expectedStart, expectedEnd])
    expect(scrolledRange).toEqual([expectedStart, expectedEnd])
  })
})
