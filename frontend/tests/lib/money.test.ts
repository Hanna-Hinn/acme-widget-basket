import { describe, expect, it } from 'vitest'
import { formatMoney } from '../../src/lib/money'

describe('formatMoney', () => {
  it.each([
    ['54.37', '$54.37'],
    ['0.00', '$0.00'],
    ['2.90', '$2.90'],
    ['1234.50', '$1,234.50'],
  ])('formats the API dollar string %s as %s', (dollars, expected) => {
    expect(formatMoney(dollars)).toBe(expected)
  })
})
