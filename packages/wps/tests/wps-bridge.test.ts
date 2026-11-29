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

    const taskpaneHtml = readFileSync(resolve(distDir, 'taskpane.html'), 'utf8')
    expect(taskpaneHtml).not.toMatch(/https?:\/\/(cdn\.|fonts\.googleapis|unpkg\.com|jsdelivr)/i)
  })
})
