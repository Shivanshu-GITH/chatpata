import { describe, expect, it } from 'vitest'
import { discountPercent, formatINR } from './money'

describe('formatINR', () => {
  it('uses Indian grouping', () => {
    expect(formatINR(1299)).toBe('₹1,299')
    expect(formatINR(12499)).toBe('₹12,499')
    expect(formatINR(100000)).toBe('₹1,00,000')
    expect(formatINR(0)).toBe('₹0')
  })

  it('shows negatives with a real minus sign', () => {
    expect(formatINR(-200)).toBe('−₹200')
  })
})

describe('discountPercent', () => {
  it('rounds down so a deal is never overstated', () => {
    expect(discountPercent(119, 150)).toBe(20) // 20.67%
    expect(discountPercent(449, 520)).toBe(13) // 13.65%
  })

  it('is zero when there is no discount', () => {
    expect(discountPercent(100, 100)).toBe(0)
    expect(discountPercent(120, 100)).toBe(0)
  })
})
