import { beforeEach, describe, expect, it } from 'vitest'
import { MAX_QTY } from '../domain/pricing'
import { useBag } from './bag'

const bag = () => useBag.getState()

beforeEach(() => {
  localStorage.clear()
  useBag.setState({ lines: [], couponCode: null, wishlist: [] })
})

describe('bag store', () => {
  it('adds a new line and merges repeat adds of the same variant', () => {
    bag().add('bikaneri-bhujia', '200g')
    bag().add('bikaneri-bhujia', '200g', 2)
    bag().add('bikaneri-bhujia', '400g')
    expect(bag().lines).toEqual([
      { productId: 'bikaneri-bhujia', variantId: '200g', qty: 3 },
      { productId: 'bikaneri-bhujia', variantId: '400g', qty: 1 },
    ])
  })

  it('caps a line at the maximum and reports how many were added', () => {
    expect(bag().add('kaju-katli', '250g', 8)).toBe(8)
    expect(bag().add('kaju-katli', '250g', 5)).toBe(MAX_QTY - 8)
    expect(bag().add('kaju-katli', '250g')).toBe(0)
    expect(bag().lines[0].qty).toBe(MAX_QTY)
  })

  it('keeps quantities between 1 and the maximum', () => {
    bag().add('kaju-katli', '250g')
    bag().setQty('kaju-katli', '250g', 0)
    expect(bag().lines[0].qty).toBe(1)
    bag().setQty('kaju-katli', '250g', 99)
    expect(bag().lines[0].qty).toBe(MAX_QTY)
  })

  it('changes a variant in place, or merges into an existing line of that variant', () => {
    bag().add('kaju-katli', '250g', 2)
    bag().add('masala-chai', '100g')
    bag().changeVariant('kaju-katli', '250g', '500g')
    expect(bag().lines[0]).toEqual({ productId: 'kaju-katli', variantId: '500g', qty: 2 })

    bag().add('kaju-katli', '1kg', 9)
    bag().changeVariant('kaju-katli', '500g', '1kg')
    expect(bag().lines).toEqual([
      { productId: 'masala-chai', variantId: '100g', qty: 1 },
      { productId: 'kaju-katli', variantId: '1kg', qty: MAX_QTY },
    ])
  })

  it('restores a removed line to where it was', () => {
    bag().add('bikaneri-bhujia', '200g')
    bag().add('kaju-katli', '250g')
    bag().add('masala-chai', '100g')
    const removed = bag().lines[1]
    bag().remove('kaju-katli', '250g')
    bag().restore(removed, 1)
    expect(bag().lines.map((l) => l.productId)).toEqual(['bikaneri-bhujia', 'kaju-katli', 'masala-chai'])
  })

  it('stores coupon codes in upper case and clears everything on clear()', () => {
    bag().add('bikaneri-bhujia', '200g')
    bag().applyCoupon(' pehlibite ')
    expect(bag().couponCode).toBe('PEHLIBITE')
    bag().clear()
    expect(bag().lines).toEqual([])
    expect(bag().couponCode).toBeNull()
  })

  it('drops saved lines that no longer match the catalogue when reloading', async () => {
    localStorage.setItem(
      'chatpata-bag',
      JSON.stringify({
        version: 1,
        state: {
          lines: [
            { productId: 'bikaneri-bhujia', variantId: '200g', qty: 50 },
            { productId: 'discontinued', variantId: 'x', qty: 1 },
          ],
          couponCode: 'TEEKHA15',
          wishlist: ['kaju-katli', 7],
        },
      }),
    )
    await useBag.persist.rehydrate()
    expect(bag().lines).toEqual([{ productId: 'bikaneri-bhujia', variantId: '200g', qty: MAX_QTY }])
    expect(bag().couponCode).toBe('TEEKHA15')
    expect(bag().wishlist).toEqual(['kaju-katli'])
  })
})
