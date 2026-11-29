import { describe, expect, it } from 'vitest'
import { fileAddressBasename, parseFileAddress } from '../src/client/resource-address.ts'

describe('DSH resource address parser', () => {
  it('parses session-scoped Chinese and Windows paths', () => {
    const addr = 'dsh-resource://file/session/sess-123/%E7%9C%81%E7%A7%91%E6%8A%80%E5%8E%85.docx'
    const parsed = parseFileAddress(addr)
    expect(parsed).toEqual({
      scope: 'session',
      sessionId: 'sess-123',
      path: '省科技厅.docx',
    })
    expect(fileAddressBasename(addr)).toBe('省科技厅.docx')
  })

  it('parses absolute Windows drive paths', () => {
    const addr = 'dsh-resource://file/absolute/D:/Agent/Work_Space_dsh/%E9%80%9A%E7%9F%A5.docx'
    const parsed = parseFileAddress(addr)
    expect(parsed).toEqual({
      scope: 'absolute',
      path: 'D:/Agent/Work_Space_dsh/通知.docx',
    })
    expect(fileAddressBasename(addr)).toBe('通知.docx')
  })
})
