import { COUPONS } from '../data/coupons'
import { findProduct } from '../data/products'
import { formatINR } from './money'
import type { BagLine, Coupon, Product, Variant } from './types'

// One place for every money rule, so the bag, coupons, checkout and success
// screens can never disagree about a total. All functions are pure.

export const FREE_DELIVERY_MIN = 999
export const DELIVERY_FEE = 49
export const COD_LIMIT = 5000
export const MAX_QTY = 10

export interface ResolvedLine {
  line: BagLine
  product: Product
  variant: Variant
  /** Selling price × qty */
  lineTotal: number
  /** MRP × qty */
  lineMrp: number
}

/** Joins bag lines to the catalogue. Lines whose product or variant no longer exists are dropped. */
export function resolveLines(lines: BagLine[]): ResolvedLine[] {
  const out: ResolvedLine[] = []
  for (const line of lines) {
    const product = findProduct(line.productId)
    const variant = product?.variants.find((v) => v.id === line.variantId)
    if (!product || !variant || line.qty < 1) continue
    out.push({
      line,
      product,
      variant,
      lineTotal: variant.price * line.qty,
      lineMrp: variant.mrp * line.qty,
    })
  }
  return out
}

export type CouponCheck =
  | { ok: true; discount: number }
  | { ok: false; reason: string; shortfall?: number; expired?: true }

function endOfDay(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map(Number)
  return new Date(y, m - 1, d, 23, 59, 59, 999)
}

export function isExpired(coupon: Coupon, now: Date): boolean {
  return now.getTime() > endOfDay(coupon.expiresOn).getTime()
}

export function formatExpiry(coupon: Coupon): string {
  return endOfDay(coupon.expiresOn).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

/** The amount a coupon looks at: the whole bag, or only its category. */
function couponBase(coupon: Coupon, items: ResolvedLine[]): number {
  return items
    .filter((i) => !coupon.category || i.product.category === coupon.category)
    .reduce((sum, i) => sum + i.lineTotal, 0)
}

export function couponDiscount(coupon: Coupon, base: number): number {
  const raw =
    coupon.rule.kind === 'flat'
      ? coupon.rule.amount
      : Math.min(Math.floor((base * coupon.rule.percent) / 100), coupon.rule.maxDiscount)
  // A coupon can never take more off than the items it applies to.
  return Math.max(0, Math.min(raw, base))
}

/** Can this coupon be used on this bag right now? If not, says why in shopper language. */
export function checkCoupon(coupon: Coupon, items: ResolvedLine[], now: Date): CouponCheck {
  if (isExpired(coupon, now)) {
    return { ok: false, reason: `Expired on ${formatExpiry(coupon)}`, expired: true }
  }
  if (items.length === 0) {
    return { ok: false, reason: 'Add something to your bag first' }
  }
  const base = couponBase(coupon, items)
  if (coupon.category && base === 0) {
    return { ok: false, reason: 'Only works on mithai. Add some to unlock' }
  }
  if (base < coupon.minOrder) {
    const shortfall = coupon.minOrder - base
    const scope = coupon.category ? ' of mithai' : ''
    return { ok: false, reason: `Add ${formatINR(shortfall)} more${scope} to unlock`, shortfall }
  }
  return { ok: true, discount: couponDiscount(coupon, base) }
}

export function findCoupon(code: string): Coupon | undefined {
  const wanted = code.trim().toUpperCase()
  return COUPONS.find((c) => c.code === wanted)
}

export type ManualCodeResult = { ok: true; coupon: Coupon } | { ok: false; error: string }

/** Validates a code typed by the shopper and explains exactly what is wrong. */
export function validateCouponCode(input: string, items: ResolvedLine[], now: Date): ManualCodeResult {
  const code = input.trim().toUpperCase()
  if (!code) return { ok: false, error: 'Type a coupon code first.' }
  if (!/^[A-Z0-9]+$/.test(code)) {
    return { ok: false, error: 'Coupon codes only use letters and numbers, no spaces or symbols.' }
  }
  const coupon = findCoupon(code)
  if (!coupon) {
    return { ok: false, error: `We couldn't find “${code}”. Check the spelling, or pick a coupon below.` }
  }
  const check = checkCoupon(coupon, items, now)
  if (!check.ok) return { ok: false, error: `${coupon.code} can't be used yet: ${lowerFirst(check.reason)}.` }
  return { ok: true, coupon }
}

function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1)
}

export interface CouponOption {
  coupon: Coupon
  check: CouponCheck
}

/** All coupons, split into the ones that work now and the ones that don't. Available ones are sorted biggest saving first. */
export function couponOptions(items: ResolvedLine[], now: Date) {
  const options: CouponOption[] = COUPONS.map((coupon) => ({ coupon, check: checkCoupon(coupon, items, now) }))
  const available = options
    .filter((o) => o.check.ok)
    .sort((a, b) => discountOf(b) - discountOf(a))
  const unavailable = options.filter((o) => !o.check.ok)
  return { available, unavailable, best: available[0]?.coupon.code ?? null }
}

function discountOf(option: CouponOption): number {
  return option.check.ok ? option.check.discount : 0
}

/**
 * Free delivery from ₹999, otherwise ₹49. It is judged on the bag value before
 * the coupon, so applying a coupon can never suddenly add a delivery fee.
 */
export function delivery(subtotal: number): { fee: number; shortfall: number } {
  if (subtotal <= 0 || subtotal >= FREE_DELIVERY_MIN) return { fee: 0, shortfall: 0 }
  return { fee: DELIVERY_FEE, shortfall: FREE_DELIVERY_MIN - subtotal }
}

export interface Totals {
  items: ResolvedLine[]
  itemCount: number
  totalMrp: number
  productDiscount: number
  /** What the items cost after product discounts, before any coupon. */
  subtotal: number
  coupon: { code: string; discount: number } | null
  /** Set when a coupon is still in the bag but the bag no longer qualifies for it. */
  couponIssue: { code: string; reason: string } | null
  deliveryFee: number
  /** Rupees still needed for free delivery; 0 when it is already free. */
  freeDeliveryShortfall: number
  payable: number
  /** Product discount + coupon discount. */
  savings: number
}

export function computeTotals(lines: BagLine[], couponCode: string | null, now: Date): Totals {
  const items = resolveLines(lines)
  const itemCount = items.reduce((n, i) => n + i.line.qty, 0)
  const totalMrp = items.reduce((sum, i) => sum + i.lineMrp, 0)
  const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0)
  const productDiscount = totalMrp - subtotal

  let coupon: Totals['coupon'] = null
  let couponIssue: Totals['couponIssue'] = null
  if (couponCode) {
    const found = findCoupon(couponCode)
    if (!found) {
      couponIssue = { code: couponCode, reason: 'This coupon no longer exists' }
    } else {
      const check = checkCoupon(found, items, now)
      if (check.ok) coupon = { code: found.code, discount: check.discount }
      else couponIssue = { code: found.code, reason: check.reason }
    }
  }
  const couponOff = coupon?.discount ?? 0

  const { fee: deliveryFee, shortfall: freeDeliveryShortfall } = delivery(subtotal)

  return {
    items,
    itemCount,
    totalMrp,
    productDiscount,
    subtotal,
    coupon,
    couponIssue,
    deliveryFee,
    freeDeliveryShortfall,
    payable: subtotal - couponOff + deliveryFee,
    savings: productDiscount + couponOff,
  }
}
