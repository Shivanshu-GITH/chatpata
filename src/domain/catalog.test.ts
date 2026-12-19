import { describe, expect, it } from 'vitest'
import { PRODUCTS, findProduct } from '../data/products'
import { cardVariant, countByCategory, queryProducts } from './catalog'
import { discountPercent } from './money'

const all = { category: null, search: '', sort: 'popular' as const }

describe('cardVariant', () => {
  it('shows the cheapest variant that is in stock', () => {
    expect(cardVariant(findProduct('kaju-katli')!).id).toBe('250g')
    // Kolhapuri makhana is sold out, so the card shows Mild (same price as Teekha, listed first).
    expect(cardVariant(findProduct('masala-makhana')!).id).toBe('mild')
  })
})

describe('queryProducts', () => {
  it('sorts by price both ways', () => {
    const asc = queryProducts(PRODUCTS, { ...all, sort: 'price-asc' }).map((p) => cardVariant(p).price)
    expect(asc).toEqual([...asc].sort((a, b) => a - b))
    const desc = queryProducts(PRODUCTS, { ...all, sort: 'price-desc' }).map((p) => cardVariant(p).price)
    expect(desc).toEqual([...desc].sort((a, b) => b - a))
  })

  it('sorts by biggest discount', () => {
    const offs = queryProducts(PRODUCTS, { ...all, sort: 'discount' }).map((p) => {
      const v = cardVariant(p)
      return discountPercent(v.price, v.mrp)
    })
    expect(offs).toEqual([...offs].sort((a, b) => b - a))
  })

  it('filters by category', () => {
    const mithai = queryProducts(PRODUCTS, { ...all, category: 'mithai' })
    expect(mithai.length).toBeGreaterThan(0)
    expect(mithai.every((p) => p.category === 'mithai')).toBe(true)
  })

  it('searches name, brand, origin and category, ignoring case and word order', () => {
    expect(queryProducts(PRODUCTS, { ...all, search: 'BHUJIA' }).map((p) => p.id)).toEqual(['bikaneri-bhujia'])
    expect(queryProducts(PRODUCTS, { ...all, search: 'kolkata' }).map((p) => p.id)).toEqual(['rosogolla'])
    expect(queryProducts(PRODUCTS, { ...all, search: 'delhi katli' }).map((p) => p.id)).toEqual(['kaju-katli'])
    expect(queryProducts(PRODUCTS, { ...all, search: 'pizza' })).toEqual([])
  })

  it('counts matches per category for the filter chips', () => {
    const counts = countByCategory(PRODUCTS, '')
    expect(counts.all).toBe(PRODUCTS.length)
    expect(counts.namkeen + counts.crisps + counts.mithai + counts.sips).toBe(PRODUCTS.length)
  })
})
