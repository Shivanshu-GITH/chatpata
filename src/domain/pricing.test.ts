import { describe, expect, it } from 'vitest'
import { COUPONS } from '../data/coupons'
import { PRODUCTS } from '../data/products'
import {
  DELIVERY_FEE,
  checkCoupon,
  computeTotals,
  couponDiscount,
  couponOptions,
  delivery,
  resolveLines,
  validateCouponCode,
} from './pricing'
import type { BagLine } from './types'

const NOW = new Date(2026, 11, 20, 12, 0) // 20 Dec 2026, noon
const coupon = (code: string) => COUPONS.find((c) => c.code === code)!

// Prices used below: bhujia 200 g ₹119 (MRP ₹150), kaju katli 1 kg ₹1,599 (MRP ₹2,080),
// kaju katli 250 g ₹449 (MRP ₹520), chai 100 g ₹199 (MRP ₹250).
const bhujia = (qty: number): BagLine => ({ productId: 'bikaneri-bhujia', variantId: '200g', qty })
const katliKg = (qty: number): BagLine => ({ productId: 'kaju-katli', variantId: '1kg', qty })
const katliSmall = (qty: number): BagLine => ({ productId: 'kaju-katli', variantId: '250g', qty })
const chai = (qty: number): BagLine => ({ productId: 'masala-chai', variantId: '100g', qty })

describe('catalogue', () => {
  it('has at least 12 products, each with a real discount on every variant', () => {
    expect(PRODUCTS.length).toBeGreaterThanOrEqual(12)
    for (const p of PRODUCTS) {
      for (const v of p.variants) expect(v.price).toBeLessThan(v.mrp)
    }
  })

  it('has at least 5 coupons with both flat and percentage rules', () => {
    expect(COUPONS.length).toBeGreaterThanOrEqual(5)
    expect(COUPONS.some((c) => c.rule.kind === 'flat')).toBe(true)
    expect(COUPONS.some((c) => c.rule.kind === 'percent')).toBe(true)
  })
})

describe('computeTotals', () => {
  it('is all zeros for an empty bag, with no delivery fee', () => {
    const t = computeTotals([], null, NOW)
    expect(t).toMatchObject({ itemCount: 0, totalMrp: 0, subtotal: 0, deliveryFee: 0, payable: 0, savings: 0 })
    expect(t.freeDeliveryShortfall).toBe(0)
  })

  it('charges ₹49 delivery below ₹999 and says how much more is needed', () => {
    const t = computeTotals([bhujia(2)], null, NOW) // ₹238
    expect(t.subtotal).toBe(238)
    expect(t.totalMrp).toBe(300)
    expect(t.productDiscount).toBe(62)
    expect(t.deliveryFee).toBe(DELIVERY_FEE)
    expect(t.freeDeliveryShortfall).toBe(761)
    expect(t.payable).toBe(238 + 49)
  })

  it('switches to free delivery once the bag crosses ₹999', () => {
    const below = computeTotals([katliSmall(1), chai(2), bhujia(1)], null, NOW) // ₹966
    expect(below.deliveryFee).toBe(49)
    expect(below.freeDeliveryShortfall).toBe(33)
    const above = computeTotals([katliSmall(1), chai(3)], null, NOW) // ₹1,046
    expect(above.deliveryFee).toBe(0)
    expect(above.freeDeliveryShortfall).toBe(0)
  })

  it('applies a flat coupon and keeps every number consistent', () => {
    const t = computeTotals([katliKg(1)], 'CHATPATA200', NOW) // ₹1,599
    expect(t.coupon).toEqual({ code: 'CHATPATA200', discount: 200 })
    expect(t.payable).toBe(1599 - 200)
    expect(t.savings).toBe(2080 - 1599 + 200)
    expect(t.totalMrp - t.productDiscount - (t.coupon?.discount ?? 0) + t.deliveryFee).toBe(t.payable)
  })

  it('caps a percentage coupon at its maximum', () => {
    const t = computeTotals([katliKg(2)], 'TEEKHA15', NOW) // ₹3,198 × 15% = ₹479, cap ₹300
    expect(t.coupon?.discount).toBe(300)
  })

  it('rounds a percentage discount down to whole rupees', () => {
    const t = computeTotals([katliSmall(1), chai(3)], 'TEEKHA15', NOW) // ₹1,046 × 15% = ₹156.9
    expect(t.coupon?.discount).toBe(156)
  })

  it('keeps delivery free when a coupon takes the total under ₹999', () => {
    const t = computeTotals([katliSmall(1), chai(3)], 'PEHLIBITE', NOW) // ₹1,046 − ₹100
    expect(t.deliveryFee).toBe(0)
    expect(t.payable).toBe(946)
  })

  it('stops counting a coupon when the bag no longer qualifies, and says why', () => {
    const t = computeTotals([bhujia(1)], 'CHATPATA200', NOW) // ₹119
    expect(t.coupon).toBeNull()
    expect(t.couponIssue).toEqual({ code: 'CHATPATA200', reason: 'Add ₹1,380 more to unlock' })
    expect(t.payable).toBe(119 + 49)
  })

  it('ignores lines for products that no longer exist', () => {
    const t = computeTotals([{ productId: 'gone', variantId: 'x', qty: 2 }, bhujia(1)], null, NOW)
    expect(t.items).toHaveLength(1)
    expect(t.itemCount).toBe(1)
  })
})

describe('checkCoupon', () => {
  const items = (lines: BagLine[]) => resolveLines(lines)

  it('explains the shortfall in rupees', () => {
    const check = checkCoupon(coupon('TEEKHA15'), items([bhujia(3)]), NOW) // ₹357
    expect(check).toEqual({ ok: false, reason: 'Add ₹642 more to unlock', shortfall: 642 })
  })

  it('counts only mithai for the mithai coupon', () => {
    const noMithai = checkCoupon(coupon('MITHAAS20'), items([chai(5)]), NOW)
    expect(noMithai.ok).toBe(false)
    const someMithai = checkCoupon(coupon('MITHAAS20'), items([katliSmall(1), chai(5)]), NOW) // mithai ₹449
    expect(someMithai).toEqual({ ok: false, reason: 'Add ₹151 more of mithai to unlock', shortfall: 151 })
    const enough = checkCoupon(coupon('MITHAAS20'), items([katliSmall(2), chai(5)]), NOW) // mithai ₹898
    expect(enough).toEqual({ ok: true, discount: 179 }) // 20% of ₹898 = ₹179.6
  })

  it('rejects an expired coupon even when the bag is big enough', () => {
    const check = checkCoupon(coupon('DIWALI25'), items([katliKg(1)]), NOW)
    expect(check.ok).toBe(false)
    if (!check.ok) {
      expect(check.reason).toMatch(/^Expired on/)
      expect(check.expired).toBe(true)
    }
  })

  it('treats the expiry date as valid until the end of that day', () => {
    const lastDay = new Date(2027, 0, 15, 23, 0)
    const nextDay = new Date(2027, 0, 16, 0, 1)
    expect(checkCoupon(coupon('MITHAAS20'), items([katliKg(1)]), lastDay).ok).toBe(true)
    expect(checkCoupon(coupon('MITHAAS20'), items([katliKg(1)]), nextDay).ok).toBe(false)
  })

  it('never discounts more than the eligible amount', () => {
    expect(couponDiscount(coupon('CHATPATA200'), 150)).toBe(150)
  })
})

describe('couponOptions', () => {
  it('splits coupons and puts the biggest saving first', () => {
    const { available, unavailable, best } = couponOptions(resolveLines([katliKg(2)]), NOW) // ₹3,198
    // BADABAG ₹319, TEEKHA15 ₹300, MITHAAS20 ₹250, CHATPATA200 ₹200, PEHLIBITE ₹100
    expect(available.map((o) => o.coupon.code)).toEqual(['BADABAG', 'TEEKHA15', 'MITHAAS20', 'CHATPATA200', 'PEHLIBITE'])
    expect(best).toBe('BADABAG')
    expect(unavailable.map((o) => o.coupon.code)).toEqual(['DIWALI25'])
  })

  it('has no best offer for an empty bag', () => {
    expect(couponOptions([], NOW).best).toBeNull()
  })
})

describe('validateCouponCode', () => {
  const items = resolveLines([katliKg(1)])

  it('accepts any case and surrounding spaces', () => {
    const r = validateCouponCode('  chatpata200 ', items, NOW)
    expect(r.ok).toBe(true)
  })

  it('explains each kind of mistake', () => {
    expect(validateCouponCode('', items, NOW)).toEqual({ ok: false, error: 'Type a coupon code first.' })
    expect(validateCouponCode('SAVE 10', items, NOW)).toMatchObject({ ok: false })
    const unknown = validateCouponCode('FREEFOOD', items, NOW)
    expect(unknown.ok).toBe(false)
    if (!unknown.ok) expect(unknown.error).toContain('FREEFOOD')
    const tooSmall = validateCouponCode('BADABAG', items, NOW)
    expect(tooSmall).toEqual({ ok: false, error: "BADABAG can't be used yet: add ₹1,400 more to unlock." })
  })

})

describe('delivery', () => {
  it('is free from exactly ₹999 and ₹49 below it', () => {
    expect(delivery(998)).toEqual({ fee: 49, shortfall: 1 })
    expect(delivery(999)).toEqual({ fee: 0, shortfall: 0 })
    expect(delivery(0)).toEqual({ fee: 0, shortfall: 0 })
  })
})
