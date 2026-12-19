import type { Product } from '../domain/types'
import { PRODUCTS } from './products'

// Stand-in for a product API. It waits a moment like a real network call would,
// so the loading state is real. The result is cached for the rest of the visit.

let cache: Product[] | null = null

export function getCachedProducts(): Product[] | null {
  return cache
}

export function fetchProducts(delayMs = 700): Promise<Product[]> {
  if (cache) return Promise.resolve(cache)
  return new Promise((resolve) => {
    setTimeout(() => {
      cache = PRODUCTS
      resolve(PRODUCTS)
    }, delayMs)
  })
}
