// Shared shapes for the whole store. Money is always whole rupees (integers):
// every price in the catalogue is a round rupee amount, so we never deal with paise.

export type CategoryId = 'namkeen' | 'crisps' | 'mithai' | 'sips'

export interface Category {
  id: CategoryId
  label: string
  hindi: string
}

export interface Variant {
  id: string
  label: string
  price: number
  mrp: number
  soldOut?: boolean
}

export type Pattern = 'dots' | 'stripes' | 'zigzag' | 'checks' | 'waves'
export type Motif = 'chilli' | 'leaf' | 'star' | 'drop' | 'sun' | 'flame'

/** Inputs for the drawn packet art, so every product gets its own look. */
export interface PacketArt {
  base: string
  ink: string
  accent: string
  pattern: Pattern
  motif: Motif
}

export interface Product {
  id: string
  brand: string
  name: string
  category: CategoryId
  origin: string
  blurb: string
  /** What the variants are, e.g. "Pack size" or "Heat". */
  variantName: string
  variants: Variant[]
  art: PacketArt
  rating: number
  /** Higher sells better; used for the default "Popular" sort. */
  popularity: number
}

export interface BagLine {
  productId: string
  variantId: string
  qty: number
}

export type CouponRule =
  | { kind: 'flat'; amount: number }
  | { kind: 'percent'; percent: number; maxDiscount: number }

export interface Coupon {
  code: string
  title: string
  description: string
  rule: CouponRule
  minOrder: number
  /** When set, only items from this category count towards minOrder and the discount. */
  category?: CategoryId
  /** ISO date (YYYY-MM-DD); the coupon works until the end of this day. */
  expiresOn: string
  terms: string[]
}
