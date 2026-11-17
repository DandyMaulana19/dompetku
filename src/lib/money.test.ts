import { describe, expect, it } from 'vitest'
import { formatCompact, formatInput, formatRupiah, parseRupiah } from './money'

describe('money', () => {
  it('formats rupiah without decimals', () => {
    expect(formatRupiah(1500000)).toBe('Rp 1.500.000')
    expect(formatRupiah(0)).toBe('Rp 0')
  })
  it('parses user input to integer', () => {
    expect(parseRupiah('1.500.000')).toBe(1500000)
    expect(parseRupiah('Rp 25,000abc')).toBe(25000)
    expect(parseRupiah('')).toBe(0)
    expect(parseRupiah('9'.repeat(30))).toBe(Number('9'.repeat(15)))
  })
  it('formats input and compact', () => {
    expect(formatInput(25000)).toBe('25.000')
    expect(formatInput(0)).toBe('')
    expect(formatCompact(1_500_000)).toBe('1,5 jt')
    expect(formatCompact(2_000_000)).toBe('2 jt')
    expect(formatCompact(45_000)).toBe('45 rb')
  })
})
