import { useId, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { formatINR } from '../domain/money'
import { validateCouponCode } from '../domain/pricing'
import type { Coupon } from '../domain/types'
import { CouponTicket } from '../components/CouponTicket'
import { useBag, useCouponOptions, useTotals } from '../store/bag'
import { useToast } from '../store/toast'
import styles from './Coupons.module.css'

export function Coupons() {
  const totals = useTotals()
  const { available, unavailable, best } = useCouponOptions()
  const couponCode = useBag((s) => s.couponCode)
  const applyCoupon = useBag((s) => s.applyCoupon)
  const removeCoupon = useBag((s) => s.removeCoupon)
  const showToast = useToast((s) => s.show)
  const navigate = useNavigate()

  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const inputId = useId()
  const errorId = useId()

  // Closest to unlocking first; expired coupons last.
  const locked = [...unavailable].sort((a, b) => shortfallOf(a.check) - shortfallOf(b.check))

  function apply(coupon: Coupon, discount: number) {
    const replaced = couponCode && couponCode !== coupon.code ? couponCode : null
    applyCoupon(coupon.code)
    showToast(
      `${coupon.code} applied. You save ${formatINR(discount)}${replaced ? ` (replaced ${replaced})` : ''}.`,
    )
    navigate('/bag')
  }

  function submit(event: React.FormEvent) {
    event.preventDefault()
    const result = validateCouponCode(code, totals.items, new Date())
    if (!result.ok) {
      setError(result.error)
      return
    }
    if (result.coupon.code === couponCode) {
      setError(`${result.coupon.code} is already applied to your bag.`)
      return
    }
    const option = available.find((o) => o.coupon.code === result.coupon.code)
    apply(result.coupon, option?.check.ok ? option.check.discount : 0)
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text)
      showToast(`Copied ${text}`)
    } catch {
      showToast(`Couldn't copy automatically. The code is ${text}`)
    }
  }

  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <Link to="/bag" className={styles.back}>
          ← Back to bag
        </Link>
        <p className="eyebrow">Step 1 of 3 · Coupons</p>
        <h1 className={styles.title}>Pick your deal.</h1>
        <p className={styles.context}>
          {totals.items.length > 0 ? (
            <>
              Your bag: <strong>{formatINR(totals.subtotal)}</strong> after product discounts ·{' '}
              {totals.itemCount} {totals.itemCount === 1 ? 'item' : 'items'}. One coupon per order.
            </>
          ) : (
            <>Your bag is empty, so no coupon can be used yet. Add some snacks first.</>
          )}
        </p>
      </header>

      <form className={styles.form} onSubmit={submit} noValidate>
        <label htmlFor={inputId} className={styles.formLabel}>
          Have a code?
        </label>
        <div className={styles.formRow}>
          <input
            id={inputId}
            value={code}
            onChange={(e) => {
              setCode(e.target.value.toUpperCase())
              setError(null)
            }}
            placeholder="e.g. PEHLIBITE"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={20}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
          />
          <button type="submit" className="btn btn-dark">
            Apply
          </button>
        </div>
        {error && (
          <p id={errorId} className={styles.error} role="alert">
            {error}
          </p>
        )}
      </form>

      <section aria-labelledby="available-title" className={styles.section}>
        <h2 id="available-title" className={styles.sectionTitle}>
          Available <span>({available.length})</span>
        </h2>
        {available.length === 0 ? (
          <p className={styles.none}>
            None of our coupons work on this bag yet. The ones below say exactly what would unlock them.
          </p>
        ) : (
          <ul className={styles.list}>
            {available.map(({ coupon, check }) => (
              <CouponTicket
                key={coupon.code}
                coupon={coupon}
                check={check}
                isBest={coupon.code === best && available.length > 1}
                isApplied={coupon.code === couponCode}
                onApply={() => check.ok && apply(coupon, check.discount)}
                onRemove={() => {
                  removeCoupon()
                  showToast(`${coupon.code} removed`)
                }}
                onCopy={() => copy(coupon.code)}
              />
            ))}
          </ul>
        )}
      </section>

      {locked.length > 0 && (
        <section aria-labelledby="unavailable-title" className={styles.section}>
          <h2 id="unavailable-title" className={styles.sectionTitle}>
            Unavailable <span>({locked.length})</span>
          </h2>
          <ul className={styles.list}>
            {locked.map(({ coupon, check }) => (
              <CouponTicket
                key={coupon.code}
                coupon={coupon}
                check={check}
                isApplied={false}
                onApply={() => {}}
                onRemove={() => {}}
                onCopy={() => copy(coupon.code)}
              />
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

function shortfallOf(check: { ok: boolean; shortfall?: number }): number {
  if (check.ok) return 0
  return check.shortfall ?? Number.MAX_SAFE_INTEGER
}
