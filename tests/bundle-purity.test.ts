import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

describe('DSH bundle contract & client purity', () => {
  const clientBundlePath = resolve(process.cwd(), 'lib/client.js')
  const hostBundlePath = resolve(process.cwd(), 'lib/index.js')

  it('verifies built lib/client.js ModuleLoader wrapper and zero Node builtin leaks (when built)', () => {
    if (!existsSync(clientBundlePath)) return
    const clientCode = readFileSync(clientBundlePath, 'utf8')
    expect(clientCode).toContain('window.__ModuleLoader__.load({')
    expect(clientCode).toContain('id: "docx-polisher"')
    expect(clientCode).toContain('return module.exports;')
    expect(clientCode).not.toMatch(/require\(["']node:/)
    expect(clientCode).not.toMatch(/require\(["'](fs|path|os|child_process)["']\)/)
  })

  it('verifies built lib/index.js exists and exports apply & inject (when built)', () => {
    if (!existsSync(hostBundlePath)) return
    const hostCode = readFileSync(hostBundlePath, 'utf8')
    expect(hostCode).toContain('apply')
    expect(hostCode).toContain('inject')
  })
})
