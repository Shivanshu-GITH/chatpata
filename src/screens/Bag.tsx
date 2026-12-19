import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { findProduct } from '../data/products'
import { formatINR } from '../domain/money'
import { FREE_DELIVERY_MIN } from '../domain/pricing'
import type { Product } from '../domain/types'
import { BagItem } from '../components/BagItem'
import { CloseIcon } from '../components/icons'
import { PacketArt } from '../components/PacketArt'
import { PriceSummary } from '../components/PriceSummary'
import { VariantSheet } from '../components/VariantSheet'
import { useBag, useCouponOptions, useTotals } from '../store/bag'
import { useToast } from '../store/toast'
import styles from './Bag.module.css'

export function Bag() {
  const totals = useTotals()
  const lines = useBag((s) => s.lines)
  const { setQty, remove, restore, changeVariant, toggleWishlist, removeCoupon } = useBag.getState()
  const wishlist = useBag((s) => s.wishlist)
  const showToast = useToast((s) => s.show)
  const navigate = useNavigate()
  const [picking, setPicking] = useState<Product | null>(null)
  useToastAboveStickyBar(totals.items.length > 0)

  const { available } = useCouponOptions()
  const top = available[0]
  const best = top?.check.ok ? { code: top.coupon.code, discount: top.check.discount } : null

  const saved = wishlist.map(findProduct).filter((p): p is Product => Boolean(p))

  function removeLine(productId: string, variantId: string, name: string) {
    const index = lines.findIndex((l) => l.productId === productId && l.variantId === variantId)
    const line = lines[index]
    remove(productId, variantId)
    showToast(`Removed ${name} from your bag`, { label: 'Undo', onClick: () => restore(line, index) }, 6000)
  }

  function saveForLater(productId: string, variantId: string, name: string) {
    const index = lines.findIndex((l) => l.productId === productId && l.variantId === variantId)
    const line = lines[index]
    const wasSaved = wishlist.includes(productId)
    remove(productId, variantId)
    if (!wasSaved) toggleWishlist(productId)
    showToast(
      `Moved ${name} to saved for later`,
      {
        label: 'Undo',
        onClick: () => {
          restore(line, index)
          if (!wasSaved) toggleWishlist(productId)
        },
      },
      6000,
    )
  }

  function switchVariant(productId: string, fromId: string, toId: string) {
    const merging = lines.some((l) => l.productId === productId && l.variantId === toId)
    changeVariant(productId, fromId, toId)
    if (merging) {
      const label = findProduct(productId)?.variants.find((v) => v.id === toId)?.label
      showToast(`Combined with the ${label} already in your bag`)
    }
  }

  if (totals.items.length === 0) {
    return (
      <div className={styles.page}>
        <EmptyBag />
        {saved.length > 0 && <SavedList products={saved} onMove={setPicking} onRemove={toggleWishlist} />}
        <VariantSheet product={picking} onClose={() => setPicking(null)} onAdded={(p, v, q) => {
          setPicking(null)
          showToast(`Added ${q} × ${p.name}, ${v}`)
        }} />
      </div>
    )
  }

  const progress = Math.min(100, Math.round((totals.subtotal / FREE_DELIVERY_MIN) * 100))

  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <p className="eyebrow">Step 1 of 3 · Bag</p>
        <h1 className={styles.title}>
          Your bag <span className={styles.titleCount}>{totals.itemCount} {totals.itemCount === 1 ? 'item' : 'items'}</span>
        </h1>
      </header>

      <div className={styles.layout}>
        <div className={styles.main}>
          <div className={styles.delivery} data-free={totals.freeDeliveryShortfall === 0}>
            <p>
              {totals.freeDeliveryShortfall > 0 ? (
                <>
                  Add <strong>{formatINR(totals.freeDeliveryShortfall)}</strong> more for free delivery
                </>
              ) : (
                <>
                  <strong>Free delivery</strong> unlocked on this order
                </>
              )}
            </p>
            <div
              className={styles.meter}
              role="progressbar"
              aria-label="Progress to free delivery"
              aria-valuemin={0}
              aria-valuemax={FREE_DELIVERY_MIN}
              aria-valuenow={Math.min(totals.subtotal, FREE_DELIVERY_MIN)}
              aria-valuetext={`${formatINR(totals.subtotal)} of ${formatINR(FREE_DELIVERY_MIN)}`}
            >
              <span style={{ width: `${progress}%` }} />
            </div>
          </div>

          <h2 className="visually-hidden">Items in your bag</h2>
          <ul className={styles.items}>
            {totals.items.map((item) => {
              const { productId, variantId } = item.line
              const name = `${item.product.name} (${item.variant.label})`
              return (
                <BagItem
                  key={`${productId}-${variantId}`}
                  item={item}
                  onQty={(qty) => setQty(productId, variantId, qty)}
                  onVariant={(toId) => switchVariant(productId, variantId, toId)}
                  onRemove={() => removeLine(productId, variantId, name)}
                  onSaveForLater={() => saveForLater(productId, variantId, name)}
                />
              )
            })}
          </ul>

          <Link to="/" className={styles.keepShopping}>
            ← Keep shopping
          </Link>
        </div>

        <aside className={styles.side} aria-label="Order summary">
          <section className={styles.coupon} aria-labelledby="coupon-title">
            <h2 id="coupon-title" className={styles.couponTitle}>
              Coupons
            </h2>
            {totals.coupon ? (
              <div className={styles.applied}>
                <p>
                  <span className={styles.codeTag}>{totals.coupon.code}</span> applied. You save{' '}
                  <strong>{formatINR(totals.coupon.discount)}</strong>.
                </p>
                <button type="button" className={styles.removeCoupon} onClick={removeCoupon} aria-label={`Remove coupon ${totals.coupon.code}`}>
                  <CloseIcon size={16} /> Remove
                </button>
              </div>
            ) : totals.couponIssue ? (
              <div className={styles.issue} role="alert">
                <p>
                  <span className={styles.codeTag}>{totals.couponIssue.code}</span> no longer applies:{' '}
                  {totals.couponIssue.reason.charAt(0).toLowerCase() + totals.couponIssue.reason.slice(1)}.
                </p>
                <button type="button" className={styles.removeCoupon} onClick={removeCoupon} aria-label={`Remove coupon ${totals.couponIssue.code}`}>
                  <CloseIcon size={16} /> Remove
                </button>
              </div>
            ) : (
              best && (
                <p className={styles.hint}>
                  Best offer for this bag: save <strong>{formatINR(best.discount)}</strong> with{' '}
                  <span className={styles.codeTag}>{best.code}</span>
                </p>
              )
            )}
            <Link to="/bag/coupons" className="btn btn-block">
              {totals.coupon ? 'Change coupon' : 'See all coupons'} →
            </Link>
          </section>

          <PriceSummary totals={totals} />

          <button type="button" className={`btn btn-primary btn-lg btn-block ${styles.desktopCta}`} onClick={() => navigate('/checkout')}>
            Continue to checkout · {formatINR(totals.payable)}
          </button>
        </aside>
      </div>

      {saved.length > 0 && <SavedList products={saved} onMove={setPicking} onRemove={toggleWishlist} />}

      <div className={styles.stickyBar}>
        <div>
          <p className={styles.stickyAmount}>{formatINR(totals.payable)}</p>
          <a href="#price-summary-title" className={styles.stickyLink}>
            View price details
          </a>
        </div>
        <button type="button" className="btn btn-primary btn-lg" onClick={() => navigate('/checkout')}>
          Checkout →
        </button>
      </div>

      <VariantSheet
        product={picking}
        onClose={() => setPicking(null)}
        onAdded={(p, v, q) => {
          setPicking(null)
          showToast(`Added ${q} × ${p.name}, ${v}`)
        }}
      />
    </div>
  )
}

function EmptyBag() {
  return (
    <section className={styles.empty} aria-labelledby="empty-title">
      <svg viewBox="0 0 160 160" className={styles.emptyArt} aria-hidden="true">
        <path d="M40 46 L40 136 Q40 146 50 146 L110 146 Q120 146 120 136 L120 46 Z" fill="#fffaf0" stroke="#1b1410" strokeWidth="3" />
        <path d="M40 48 L40 36 L48 28 L56 36 L64 28 L72 36 L80 28 L88 36 L96 28 L104 36 L112 28 L120 36 L120 48 Z" fill="#f4b93c" stroke="#1b1410" strokeWidth="3" strokeLinejoin="round" />
        <circle cx="66" cy="88" r="4" fill="#1b1410" />
        <circle cx="94" cy="88" r="4" fill="#1b1410" />
        <path d="M66 112 Q80 102 94 112" fill="none" stroke="#1b1410" strokeWidth="3" strokeLinecap="round" />
        <path d="M26 132 l6 -3 M134 132 l-6 -3 M30 146 h-8 M130 146 h8" stroke="#c8341f" strokeWidth="3" strokeLinecap="round" />
      </svg>
      <p className="eyebrow">Your bag</p>
      <h1 id="empty-title" className={styles.emptyTitle}>
        This packet is empty.
      </h1>
      <p className={styles.emptyText}>
        Nothing in your bag yet. The bhujia isn’t going to eat itself.
      </p>
      <Link to="/" className="btn btn-dark btn-lg">
        Browse snacks
      </Link>
    </section>
  )
}

function SavedList({
  products,
  onMove,
  onRemove,
}: {
  products: Product[]
  onMove: (p: Product) => void
  onRemove: (id: string) => void
}) {
  return (
    <section className={styles.saved} aria-labelledby="saved-title">
      <h2 id="saved-title" className={styles.savedTitle}>
        Saved for later <span>({products.length})</span>
      </h2>
      <ul className={styles.savedList}>
        {products.map((p) => (
          <li key={p.id} className={styles.savedItem}>
            <PacketArt art={p.art} brand={p.brand} name={p.name} />
            <p className={styles.savedName}>{p.name}</p>
            <div className={styles.savedActions}>
              <button type="button" className="btn btn-dark" onClick={() => onMove(p)}>
                Move to bag<span className="visually-hidden">: {p.name}</span>
              </button>
              <button type="button" className={styles.unsave} onClick={() => onRemove(p.id)} aria-label={`Remove ${p.name} from saved for later`}>
                <CloseIcon size={18} />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Lifts toasts above the sticky checkout bar on phones while this screen is shown. */
function useToastAboveStickyBar(active: boolean) {
  useEffect(() => {
    if (!active) return
    const root = document.documentElement
    root.style.setProperty('--toast-offset', 'var(--sticky-bar-h, 0px)')
    return () => {
      root.style.removeProperty('--toast-offset')
    }
  }, [active])
}
