import { useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { formatINR } from '../domain/money'
import { formatExpiry, type CouponCheck } from '../domain/pricing'
import type { Coupon } from '../domain/types'
import styles from './CouponTicket.module.css'

interface Props {
  coupon: Coupon
  check: CouponCheck
  isBest?: boolean
  isApplied?: boolean
  onApply: () => void
  onRemove: () => void
  onCopy: () => void
}

/** A coupon drawn as a tear-off ticket: the stub shows the deal, the body the details. */
export function CouponTicket({ coupon, check, isBest, isApplied, onApply, onRemove, onCopy }: Props) {
  const [showTerms, setShowTerms] = useState(false)
  const termsId = useId()
  const { rule } = coupon
  const headline = rule.kind === 'flat' ? formatINR(rule.amount) : `${rule.percent}%`

  return (
    <li className={`${styles.ticket} ${check.ok ? '' : styles.locked} ${isApplied ? styles.applied : ''}`}>
      <div className={styles.stub} aria-hidden="true">
        <span className={styles.big}>{headline}</span>
        <span className={styles.small}>off</span>
      </div>

      <div className={styles.body}>
        <div className={styles.top}>
          <span className={styles.code}>{coupon.code}</span>
          {isBest && <span className={styles.best}>Best offer</span>}
          {isApplied && <span className={styles.appliedTag}>Applied</span>}
        </div>

        <h3 className={styles.title}>{coupon.title}</h3>
        <p className={styles.desc}>{coupon.description}</p>

        {check.ok ? (
          <p className={styles.save}>
            You save <strong>{formatINR(check.discount)}</strong> on this bag
          </p>
        ) : (
          <p className={styles.reason}>{check.reason}</p>
        )}

        <p className={styles.meta}>
          <span>Min. order {formatINR(coupon.minOrder)}{coupon.category ? ' of mithai' : ''}</span>
          <span aria-hidden="true">·</span>
          <span>Valid till {formatExpiry(coupon)}</span>
        </p>

        <div className={styles.actions}>
          {isApplied ? (
            <button type="button" className="btn" onClick={onRemove} aria-label={`Remove coupon ${coupon.code}`}>
              Remove
            </button>
          ) : !check.ok ? (
            // A locked coupon gets a way forward instead of a dead button.
            !check.expired && (
              <Link to={coupon.category ? `/?cat=${coupon.category}` : '/'} className="btn">
                {coupon.category ? 'Shop mithai' : 'Add snacks'} →
              </Link>
            )
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              onClick={onApply}
              aria-label={`Apply coupon ${coupon.code}`}
            >
              Apply
            </button>
          )}
          <button type="button" className={styles.textBtn} onClick={onCopy} aria-label={`Copy code ${coupon.code}`}>
            Copy code
          </button>
          <button
            type="button"
            className={styles.textBtn}
            aria-expanded={showTerms}
            aria-controls={termsId}
            onClick={() => setShowTerms((v) => !v)}
          >
            {showTerms ? 'Hide terms' : 'Terms'}
          </button>
        </div>

        <ul id={termsId} className={styles.terms} hidden={!showTerms}>
          {coupon.terms.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </div>
    </li>
  )
}
