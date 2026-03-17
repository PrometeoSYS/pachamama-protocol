import { describe, it, expect } from 'vitest'
import { cn, formatAddress, formatSui, generateDNA, parseDNA, getExplorerUrl } from './utils'

describe('cn', () => {
  it('merges class names', () => {
    expect(cn('foo', 'bar')).toBe('foo bar')
  })

  it('handles conditional classes', () => {
    expect(cn('foo', false && 'bar', 'baz')).toBe('foo baz')
  })

  it('merges tailwind classes correctly', () => {
    expect(cn('px-2 py-1', 'px-4')).toBe('py-1 px-4')
  })
})

describe('formatAddress', () => {
  it('formats address with default chars', () => {
    const address = '0x1234567890abcdef1234567890abcdef12345678'
    expect(formatAddress(address)).toBe('0x1234...5678')
  })

  it('formats address with custom chars', () => {
    const address = '0x1234567890abcdef1234567890abcdef12345678'
    expect(formatAddress(address, 8)).toBe('0x12345678...12345678')
  })

  it('handles empty address', () => {
    expect(formatAddress('')).toBe('')
  })
})

describe('formatSui', () => {
  it('formats MIST to SUI', () => {
    expect(formatSui('1000000000')).toBe('1.00')
  })

  it('formats with decimals', () => {
    expect(formatSui('1500000000')).toBe('1.50')
  })

  it('handles bigint', () => {
    expect(formatSui(BigInt('2000000000'))).toBe('2.00')
  })
})

describe('generateDNA', () => {
  it('generates 128 character hex string (64 bytes)', () => {
    const dna = generateDNA()
    expect(dna).toHaveLength(128)
    expect(dna).toMatch(/^[0-9a-f]+$/)
  })

  it('generates unique DNA each time', () => {
    const dna1 = generateDNA()
    const dna2 = generateDNA()
    expect(dna1).not.toBe(dna2)
  })
})

describe('parseDNA', () => {
  it('parses valid DNA string', () => {
    const dna = '0102030405060708' + '00'.repeat(56) // 64 bytes
    const traits = parseDNA(dna)

    expect(traits.element).toBe(1) // 1 % 5 = 1
    expect(traits.power).toBe(2)
    expect(traits.wisdom).toBe(3)
    expect(traits.harmony).toBe(4)
    expect(traits.spirit).toBe(5)
  })

  it('handles null DNA', () => {
    const traits = parseDNA(null)
    expect(traits.element).toBe(0)
    expect(traits.power).toBe(0)
    expect(traits.wisdom).toBe(0)
  })

  it('handles undefined DNA', () => {
    const traits = parseDNA(undefined)
    expect(traits.element).toBe(0)
  })

  it('handles empty DNA', () => {
    const traits = parseDNA('')
    expect(traits.element).toBe(0)
  })

  it('handles short DNA string', () => {
    const traits = parseDNA('0102')
    expect(traits.element).toBe(0)
  })
})

describe('getExplorerUrl', () => {
  it('generates object URL', () => {
    const url = getExplorerUrl('object', '0x123')
    expect(url).toContain('/object/0x123')
    expect(url).toContain('suiscan.xyz')
  })

  it('generates transaction URL', () => {
    const url = getExplorerUrl('tx', '0xabc')
    expect(url).toContain('/tx/0xabc')
  })

  it('generates address URL', () => {
    const url = getExplorerUrl('address', '0xdef')
    expect(url).toContain('/account/0xdef')
  })
})
