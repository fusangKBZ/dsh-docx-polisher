import { useRef, useState } from 'react'
import {
  OPENAI_PROVIDER_PRESETS,
  testOpenAiConnection,
} from '@docx-polisher/core'
import {
  exportConfigBundle,
  importConfigBundle,
  type WpsAddinSettings,
} from '../settings-store.ts'

export function SettingsTab(props: {
  settings: WpsAddinSettings
  onChange: (next: WpsAddinSettings) => void
  onReloadTemplates: () => Promise<void>
  onNotify: (kind: 'info' | 'success' | 'error', text: string) => void
}) {
  const [showKey, setShowKey] = useState(false)
  const [testing, setTesting] = useState(false)
  const importRef = useRef<HTMLInputElement | null>(null)

  const handlePreset = (presetId: string) => {
    const preset = OPENAI_PROVIDER_PRESETS.find(p => p.id === presetId)
    if (!preset) return
    props.onChange({
      ...props.settings,
      presetId: preset.id,
      providerName: preset.label,
      baseUrl: preset.baseUrl,
      model: preset.defaultModel,
    })
  }

  const handleTest = async () => {
    setTesting(true)
    try {
      const res = await testOpenAiConnection(props.settings)
      props.onNotify('success', `连接成功！模型 ${res.model} 耗时 ${res.latencyMs}ms（回复：${res.reply}）`)
    } catch (err) {
      props.onNotify('error', err instanceof Error ? err.message : String(err))
    } finally {
      setTesting(false)
    }
  }

  const handleExport = async () => {
    const json = await exportConfigBundle()
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'docx-polisher-wps-config.json'
    a.click()
    URL.revokeObjectURL(url)
    props.onNotify('success', '已导出配置与自定义模板（API Key 已自动脱敏）')
  }

  const handleImport = async (file: File | undefined) => {
    if (!file) return
    try {
      const text = await file.text()
      const merged = await importConfigBundle(text)
      props.onChange(merged)
      await props.onReloadTemplates()
      props.onNotify('success', '已导入配置与自定义模板')
    } catch (err) {
      props.onNotify('error', err instanceof Error ? err.message : String(err))
    }
  }

  return (
    <>
      <div className="wps-card">
        <div className="wps-section-title">
          <span>大模型接口配置（OpenAI 兼容）</span>
        </div>

        <div className="wps-field">
          <label>快捷预设</label>
          <select
            className="wps-select"
            value={props.settings.presetId}
            onChange={e => handlePreset(e.target.value)}
          >
            {OPENAI_PROVIDER_PRESETS.map(p => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <div className="wps-field">
          <label>API Base URL</label>
          <input
            className="wps-input"
            value={props.settings.baseUrl}
            onChange={e => props.onChange({ ...props.settings, baseUrl: e.target.value })}
            placeholder="https://api.deepseek.com/v1"
          />
        </div>

        <div className="wps-field">
          <label>API Key（仅保存在本机浏览器/WPS 存储中）</label>
          <div className="wps-row" style={{ flexWrap: 'nowrap' }}>
            <input
              className="wps-input"
              type={showKey ? 'text' : 'password'}
              value={props.settings.apiKey}
              onChange={e => props.onChange({ ...props.settings, apiKey: e.target.value })}
              placeholder="sk-...（本地 Ollama 可留空）"
            />
            <button type="button" className="wps-btn sm" onClick={() => setShowKey(v => !v)}>
              {showKey ? '隐藏' : '显示'}
            </button>
          </div>
        </div>

        <div className="wps-field">
          <label>模型名称（Model）</label>
          <input
            className="wps-input"
            value={props.settings.model}
            onChange={e => props.onChange({ ...props.settings, model: e.target.value })}
            placeholder="deepseek-chat"
          />
        </div>

        <button
          type="button"
          className="wps-btn primary"
          disabled={testing}
          onClick={() => void handleTest()}
        >
          {testing ? '测试连通性中...' : '测试模型连通性'}
        </button>
      </div>

      <div className="wps-card">
        <div className="wps-section-title">
          <span>审校偏好与配置迁移</span>
        </div>

        <div className="wps-field">
          <label>WPS 修订 / 批注作者名</label>
          <input
            className="wps-input"
            value={props.settings.authorName}
            onChange={e => props.onChange({ ...props.settings, authorName: e.target.value })}
            placeholder="WPS公文助手"
          />
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}>
          <input
            type="checkbox"
            checked={props.settings.autoSyncSelection}
            onChange={e => props.onChange({ ...props.settings, autoSyncSelection: e.target.checked })}
          />
          在「选区审校」页自动同步 WPS 划选文本
        </label>

        <div className="wps-row">
          <button type="button" className="wps-btn sm" onClick={() => void handleExport()}>
            导出配置与模板 JSON
          </button>
          <button type="button" className="wps-btn sm" onClick={() => importRef.current?.click()}>
            导入配置 JSON
          </button>
          <input
            ref={importRef}
            type="file"
            accept=".json"
            style={{ display: 'none' }}
            onChange={e => {
              void handleImport(e.target.files?.[0])
              e.target.value = ''
            }}
          />
        </div>
      </div>
    </>
  )
}
