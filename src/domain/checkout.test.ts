import { describe, expect, it } from 'vitest'
import {
  SEED_ADDRESSES,
  addressErrors,
  buildOrder,
  codAvailable,
  deliverySlots,
  formatAddress,
  makeOrderId,
  receiptText,
} from './checkout'
import { formatINR } from './money'
import { computeTotals } from './pricing'

const valid = { ...SEED_ADDRESSES[0] }

describe('addressErrors', () => {
  it('accepts a complete address', () => {
    expect(addressErrors(valid)).toEqual({})
  })

  it('explains each problem field', () => {
    const errors = addressErrors({ ...valid, name: '', phone: '12345', pincode: '012345', line1: 'x', city: '', state: 'Narnia' })
    expect(Object.keys(errors).sort()).toEqual(['city', 'line1', 'name', 'phone', 'pincode', 'state'])
    expect(errors.phone).toMatch(/10-digit/)
    expect(errors.pincode).toMatch(/6 digits/)
  })

  it('rejects mobile numbers that do not start with 6–9', () => {
    expect(addressErrors({ ...valid, phone: '5876543210' }).phone).toBeDefined()
    expect(addressErrors({ ...valid, phone: '6876543210' }).phone).toBeUndefined()
  })
})

describe('formatAddress', () => {
  it('joins the parts on one line', () => {
    expect(formatAddress(valid)).toBe('Flat 304, Gulmohar Residency, Sector 62, Noida, Uttar Pradesh 201309')
  })
})

describe('deliverySlots', () => {
  const now = new Date(2026, 11, 19, 22, 30) // Sat 19 Dec 2026, late evening

  it('offers three windows on each of the next three days, starting tomorrow', () => {
    const slots = deliverySlots(now)
    expect(slots).toHaveLength(9)
    expect(slots[0]).toMatchObject({ id: '2026-12-20-0', dayLabel: 'Tomorrow', window: '8 AM – 12 PM' })
    expect(slots[8].date).toBe('2026-12-22')
  })

  it('rolls over the end of a month', () => {
    const slots = deliverySlots(new Date(2026, 11, 31, 9))
    expect(slots[0].date).toBe('2027-01-01')
  })
})

describe('codAvailable', () => {
  it('allows cash on delivery only under ₹5,000', () => {
    expect(codAvailable(4999)).toBe(true)
    expect(codAvailable(5000)).toBe(false)
  })
})

describe('makeOrderId', () => {
  it('uses the date and four unambiguous characters', () => {
    const id = makeOrderId(new Date(2026, 11, 19), () => 0)
    expect(id).toBe('CP-261219-AAAA')
    expect(makeOrderId(new Date(2026, 11, 19))).toMatch(/^CP-261219-[A-HJ-NP-Z2-9]{4}$/)
  })
})

describe('buildOrder', () => {
  it('snapshots the items and totals so they survive the bag being cleared', () => {
    const now = new Date(2026, 11, 19, 12)
    const totals = computeTotals([{ productId: 'kaju-katli', variantId: '250g', qty: 2 }], 'PEHLIBITE', now)
    const slot = deliverySlots(now)[0]
    const order = buildOrder(totals, { method: 'upi', label: 'UPI · Google Pay' }, valid, slot, now, () => 0.5)

    expect(order.items).toEqual([
      { productId: 'kaju-katli', brand: expect.any(String), name: 'Kaju Katli', variant: '250 g', qty: 2, lineTotal: 898 },
    ])
    expect(order.totals.payable).toBe(847) // ₹898 − ₹100 coupon + ₹49 delivery (₹898 is under ₹999)
    expect(order.totals).not.toHaveProperty('items')
    expect(order.methodLabel).toBe('UPI · Google Pay')
    expect(JSON.parse(JSON.stringify(order))).toEqual(order) // safe to persist
  })
})

describe('receiptText', () => {
  it('lists the order, items, totals and delivery', () => {
    const now = new Date(2026, 11, 19, 18, 5)
    const totals = computeTotals([{ productId: 'kaju-katli', variantId: '250g', qty: 2 }], 'PEHLIBITE', now)
    const order = buildOrder(totals, { method: 'cod', label: 'Cash on delivery' }, valid, deliverySlots(now)[0], now, () => 0)
    const text = receiptText(order, formatINR)

    expect(text).toContain('Order ID: CP-261219-AAAA')
    expect(text).toContain('2 × Kaju Katli (250 g)  ₹898')
    expect(text).toContain('Coupon PEHLIBITE: −₹100')
    expect(text).toContain('Delivery: ₹49')
    expect(text).toContain('To pay on delivery: ₹847')
    expect(text).toContain('Arriving: Sunday, 20 December, 8 AM – 12 PM')
  })
})
