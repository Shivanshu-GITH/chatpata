import { useMemo } from 'react'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { MAX_QTY, computeTotals, couponOptions, resolveLines } from '../domain/pricing'
import type { BagLine } from '../domain/types'

// The bag is the one piece of state every screen shares. It is saved to
// localStorage so it survives a refresh, and every total is derived from it
// on the fly (never stored), so the screens cannot drift apart.

interface BagState {
  lines: BagLine[]
  couponCode: string | null
  wishlist: string[]
  /** Adds qty of a variant. Returns how many were actually added (the line is capped at MAX_QTY). */
  add: (productId: string, variantId: string, qty?: number) => number
  setQty: (productId: string, variantId: string, qty: number) => void
  remove: (productId: string, variantId: string) => void
  /** Swaps a line to another variant, merging with an existing line of that variant. */
  changeVariant: (productId: string, fromVariantId: string, toVariantId: string) => void
  /** Puts a removed line back at its old position (for "Undo"). */
  restore: (line: BagLine, index: number) => void
  applyCoupon: (code: string) => void
  removeCoupon: () => void
  toggleWishlist: (productId: string) => void
  clear: () => void
}

const same = (l: BagLine, productId: string, variantId: string) =>
  l.productId === productId && l.variantId === variantId

const clampQty = (qty: number) => Math.max(1, Math.min(MAX_QTY, Math.floor(qty)))

export const useBag = create<BagState>()(
  persist(
    (set, get) => ({
      lines: [],
      couponCode: null,
      wishlist: [],

      add: (productId, variantId, qty = 1) => {
        const existing = get().lines.find((l) => same(l, productId, variantId))
        const before = existing?.qty ?? 0
        const after = Math.min(MAX_QTY, before + qty)
        if (after === before) return 0
        set(({ lines }) => ({
          lines: existing
            ? lines.map((l) => (same(l, productId, variantId) ? { ...l, qty: after } : l))
            : [...lines, { productId, variantId, qty: after }],
        }))
        return after - before
      },

      setQty: (productId, variantId, qty) =>
        set(({ lines }) => ({
          lines: lines.map((l) => (same(l, productId, variantId) ? { ...l, qty: clampQty(qty) } : l)),
        })),

      remove: (productId, variantId) =>
        set(({ lines }) => ({ lines: lines.filter((l) => !same(l, productId, variantId)) })),

      changeVariant: (productId, fromVariantId, toVariantId) =>
        set(({ lines }) => {
          if (fromVariantId === toVariantId) return { lines }
          const from = lines.find((l) => same(l, productId, fromVariantId))
          if (!from) return { lines }
          const target = lines.find((l) => same(l, productId, toVariantId))
          if (target) {
            // Merge into the line that already has the new variant.
            return {
              lines: lines
                .filter((l) => l !== from)
                .map((l) => (l === target ? { ...l, qty: Math.min(MAX_QTY, l.qty + from.qty) } : l)),
            }
          }
          return { lines: lines.map((l) => (l === from ? { ...l, variantId: toVariantId } : l)) }
        }),

      restore: (line, index) =>
        set(({ lines }) => {
          if (lines.some((l) => same(l, line.productId, line.variantId))) return { lines }
          const next = [...lines]
          next.splice(Math.min(index, next.length), 0, line)
          return { lines: next }
        }),

      applyCoupon: (code) => set({ couponCode: code.trim().toUpperCase() }),
      removeCoupon: () => set({ couponCode: null }),

      toggleWishlist: (productId) =>
        set(({ wishlist }) => ({
          wishlist: wishlist.includes(productId)
            ? wishlist.filter((id) => id !== productId)
            : [...wishlist, productId],
        })),

      clear: () => set({ lines: [], couponCode: null }),
    }),
    {
      name: 'chatpata-bag',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: ({ lines, couponCode, wishlist }) => ({ lines, couponCode, wishlist }),
      // Saved data can be stale or hand-edited: keep only lines that still match the catalogue.
      merge: (saved, current) => {
        const s = (saved ?? {}) as Partial<BagState>
        const lines = Array.isArray(s.lines)
          ? resolveLines(s.lines).map((r) => ({ ...r.line, qty: clampQty(r.line.qty) }))
          : []
        return {
          ...current,
          lines,
          couponCode: typeof s.couponCode === 'string' ? s.couponCode : null,
          wishlist: Array.isArray(s.wishlist) ? s.wishlist.filter((id) => typeof id === 'string') : [],
        }
      },
    },
  ),
)

// Keep several open tabs in step: when another tab saves the bag, reload it here.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === 'chatpata-bag') void useBag.persist.rehydrate()
  })
}

/** Every total for the current bag. Recomputed whenever the bag or coupon changes. */
export function useTotals() {
  const lines = useBag((s) => s.lines)
  const couponCode = useBag((s) => s.couponCode)
  // Reads the clock on purpose: coupon expiry depends on today's date.
  // oxlint-disable-next-line react/purity
  return useMemo(() => computeTotals(lines, couponCode, new Date()), [lines, couponCode])
}

export function useItemCount() {
  return useBag((s) => s.lines.reduce((n, l) => n + l.qty, 0))
}

/** Every coupon, split into usable and not, for the current bag. */
export function useCouponOptions() {
  const totals = useTotals()
  // Reads the clock on purpose: coupon expiry depends on today's date.
  // oxlint-disable-next-line react/purity
  return useMemo(() => couponOptions(totals.items, new Date()), [totals.items])
}
