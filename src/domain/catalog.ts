import { CATEGORIES } from '../data/products'
import { discountPercent } from './money'
import type { CategoryId, Product, Variant } from './types'

export type SortKey = 'popular' | 'price-asc' | 'price-desc' | 'discount'

export const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: 'popular', label: 'Most loved' },
  { key: 'price-asc', label: 'Price: low to high' },
  { key: 'price-desc', label: 'Price: high to low' },
  { key: 'discount', label: 'Biggest discount' },
]

export function isSortKey(value: string | null): value is SortKey {
  return SORT_OPTIONS.some((o) => o.key === value)
}

export function isCategoryId(value: string | null): value is CategoryId {
  return CATEGORIES.some((c) => c.id === value)
}

/** The variant a card shows: the cheapest one in stock, or the first if all are sold out. */
export function cardVariant(product: Product): Variant {
  const inStock = product.variants.filter((v) => !v.soldOut)
  const pool = inStock.length > 0 ? inStock : product.variants
  return pool.reduce((cheapest, v) => (v.price < cheapest.price ? v : cheapest))
}

export function isSoldOut(product: Product): boolean {
  return product.variants.every((v) => v.soldOut)
}

export interface ListingQuery {
  category: CategoryId | null
  search: string
  sort: SortKey
}

function matchesSearch(product: Product, search: string): boolean {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length === 0) return true
  const category = CATEGORIES.find((c) => c.id === product.category)
  const haystack = [product.name, product.brand, product.origin, category?.label ?? '']
    .join(' ')
    .toLowerCase()
  return words.every((w) => haystack.includes(w))
}

/** Filters by category and search words, then sorts. Ties keep the "most loved" order. */
export function queryProducts(products: Product[], { category, search, sort }: ListingQuery): Product[] {
  const filtered = products.filter(
    (p) => (!category || p.category === category) && matchesSearch(p, search),
  )
  const byPopularity = [...filtered].sort((a, b) => b.popularity - a.popularity)
  const price = (p: Product) => cardVariant(p).price
  const off = (p: Product) => {
    const v = cardVariant(p)
    return discountPercent(v.price, v.mrp)
  }
  switch (sort) {
    case 'price-asc':
      return byPopularity.sort((a, b) => price(a) - price(b))
    case 'price-desc':
      return byPopularity.sort((a, b) => price(b) - price(a))
    case 'discount':
      return byPopularity.sort((a, b) => off(b) - off(a))
    default:
      return byPopularity
  }
}

export function countByCategory(products: Product[], search: string): Record<CategoryId | 'all', number> {
  const counts = { all: 0, namkeen: 0, crisps: 0, mithai: 0, sips: 0 }
  for (const p of products) {
    if (!matchesSearch(p, search)) continue
    counts.all++
    counts[p.category]++
  }
  return counts
}

/** Small print for a packet label: "Net 200 g" for sizes, "Teekha" for flavours. */
export function packetFootnote(product: Product, variant: Variant): string {
  return product.variantName === 'Heat' ? variant.label : `Net ${variant.label}`
}
