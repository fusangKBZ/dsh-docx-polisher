import React from 'react'
import type { Context } from '@deepseek-ai/cordis'
import type { BetterSidebarService } from 'dsh-better-sidebar'
import type {} from 'dsh-better-sidebar'
import { DocxReviewer, WORKBENCH_TAB_ID } from './DocxReviewer.tsx'
import { fileAddressBasename, parseFileAddress } from './resource-address.ts'
import { Workbench } from './Workbench.tsx'

export const inject: string[] = []

const NATIVE_DOCX_TAB_ID = 'docx-polisher:docx'
const NATIVE_DOCX_TAB_KIND = 'docx-polisher'

interface NativeTabInfoHook {
  (): {
    tab: {
      id: string
      kind: string
      title: string
      contentId: string
      visible: boolean
    }
  }
}

interface NativeSidebarTabsService {
  register(def: {
    id: string
    kind: string
    multiple?: boolean
    keepMounted?: boolean
    patterns?: readonly string[]
    priority?: 'extension' | 'builtin' | 'fallback'
    canOpen?: (address: string) => boolean
    title: (address: string) => string
  }): () => void
}

interface NativeSlotsService {
  inject(key: string, callback: () => () => void): () => void
  register(
    options: { name: string; key: string; inject?: () => Record<string, unknown> },
    component: unknown,
  ): () => void
}

function DocxPolisherIcon({ size = 14 }: { size?: number }): React.ReactElement {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="2.2" y="1.6" width="11.6" height="12.8" rx="1.8" stroke="currentColor" strokeWidth="1.3" />
      <path d="M4.8 5.2h6.4M4.8 8h6.4M4.8 10.8h4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="11.8" cy="11.2" r="2.2" fill="#2563eb" />
    </svg>
  )
}

function isDocxPath(path: string): boolean {
  return path.toLowerCase().endsWith('.docx')
}

function NativeDocxTabBody(props: { ctx: Context; useTabInfo: NativeTabInfoHook }): React.ReactElement | null {
  const { tab } = props.useTabInfo()
  const parsed = parseFileAddress(tab.contentId)
  if (!parsed || !isDocxPath(parsed.path)) return null

  const sidebar = (props.ctx as unknown as { get(k: string): unknown }).get('betterSidebar') as BetterSidebarService | undefined
  const activeSessionId = parsed.scope === 'session'
    ? parsed.sessionId
    : sidebar?.getSnapshot?.().sessionId ?? ''

  return (
    <DocxReviewer
      sidebar={sidebar}
      scope={{ sessionId: activeSessionId }}
      path={parsed.path}
      title={fileAddressBasename(tab.contentId)}
    />
  )
}

export function apply(ctx: Context): void {
  // 1. Native DSH right-sidebar *.docx handler (outranks built-in read-only Office->PDF preview)
  ctx.inject(['sidebarRightTabs', 'slots'], (nativeCtx) => {
    const anyCtx = nativeCtx as unknown as {
      get(key: string): unknown
      sidebarRightTabs?: NativeSidebarTabsService
      slots?: NativeSlotsService
      effect: Context['effect']
    }
    const tabs = (anyCtx.sidebarRightTabs ?? anyCtx.get('sidebarRightTabs')) as NativeSidebarTabsService | undefined
    const slots = (anyCtx.slots ?? anyCtx.get('slots')) as NativeSlotsService | undefined
    if (!tabs || !slots) return

    nativeCtx.effect(() => {
      const disposeBody = slots.inject(
        'sidebar.right.pane.tab',
        () => slots.register(
          {
            name: 'sidebar.right.pane.tab',
            key: NATIVE_DOCX_TAB_ID,
            inject: () => ({ ctx: nativeCtx }),
          },
          NativeDocxTabBody,
        ),
      )
      const disposeType = tabs.register({
        id: NATIVE_DOCX_TAB_ID,
        kind: NATIVE_DOCX_TAB_KIND,
        patterns: ['*.docx'],
        priority: 'extension',
        keepMounted: true,
        canOpen: (address) => {
          const parsed = parseFileAddress(address)
          return parsed !== undefined && isDocxPath(parsed.path)
        },
        title: fileAddressBasename,
      })
      return () => {
        disposeType()
        disposeBody()
      }
    })
  })

  // 2. BetterSidebar integration: workbench tab, file actions, tab actions, and fallback file viewer
  ctx.inject(['betterSidebar'], (sidebarCtx) => {
    const sidebar = (sidebarCtx as unknown as { betterSidebar?: BetterSidebarService }).betterSidebar
    if (!sidebar) return

    sidebarCtx.effect(() => sidebar.registerFileViewer({
      id: 'docx-polisher:viewer',
      title: 'Word 审阅预览（支持划词 AI 与修订对比）',
      icon: (size) => <DocxPolisherIcon size={size} />,
      exts: ['docx'],
      priority: 10,
      fetchStrategy: 'none',
      component: (props) => <DocxReviewer sidebar={sidebar} scope={props.scope} path={props.path} title={props.title} />,
    }))

    sidebarCtx.effect(() => sidebar.registerTab({
      id: WORKBENCH_TAB_ID,
      title: 'Word 规范与润色',
      description: '多模板 Word 格式规范检查、自定义排版设置与 AI 内容审校',
      icon: (size) => <DocxPolisherIcon size={size} />,
      order: 65,
      single: true,
      component: (props) => <Workbench {...props} sidebar={sidebar} />,
    }))

    sidebarCtx.effect(() => sidebar.registerFileAction({
      id: 'docx-polisher:inspect-file',
      label: '文档规范体检与润色',
      icon: (size) => <DocxPolisherIcon size={size} />,
      row: true,
      dirs: false,
      when: (row) => !row.isDir && isDocxPath(row.path),
      run: (context) => {
        sidebar.openTab(
          {
            type: WORKBENCH_TAB_ID,
            title: 'Word 规范与润色',
            path: context.path,
            meta: { path: context.path, subTab: 'inspect' },
          },
          context.sessionId ? { sessionId: context.sessionId, cwd: context.root } : undefined,
        )
      },
    }))

    sidebarCtx.effect(() => sidebar.registerTabAction({
      id: 'docx-polisher:open-workbench',
      label: '文档规范',
      title: '在 Word 规范与润色工作台中体检或调整排版规则',
      icon: (size) => <DocxPolisherIcon size={size} />,
      when: (context) => !context.isDir && isDocxPath(context.path),
      run: (context) => {
        sidebar.openTab(
          {
            type: WORKBENCH_TAB_ID,
            title: 'Word 规范与润色',
            path: context.path,
            meta: { path: context.path, subTab: 'inspect' },
          },
          { sessionId: context.sessionId },
        )
      },
    }))
  })
}
