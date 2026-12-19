import { formatINR } from '../domain/money'
import { DELIVERY_FEE, type Totals } from '../domain/pricing'
import styles from './PriceSummary.module.css'

interface Props {
  /** Live totals, or the frozen copy saved with an order. */
  totals: Omit<Totals, 'items'>
  /** Heading shown above the rows. */
  title?: string
  /** Label for the last row, e.g. "Amount payable" or "Amount paid". */
  totalLabel?: string
}

/**
 * The bill. Used on the bag, checkout and success screens, always from the same
 * Totals object, so the numbers are identical everywhere.
 */
export function PriceSummary({ totals, title = 'Price details', totalLabel = 'Amount payable' }: Props) {
  const { itemCount, totalMrp, productDiscount, coupon, deliveryFee, payable, savings } = totals

  return (
    <section className={styles.bill} aria-labelledby="price-summary-title">
      <h2 id="price-summary-title" className={styles.title}>
        {title} <span className={styles.count}>({itemCount} {itemCount === 1 ? 'item' : 'items'})</span>
      </h2>
      <dl className={styles.rows}>
        <div className={styles.row}>
          <dt>Total MRP</dt>
          <dd>{formatINR(totalMrp)}</dd>
        </div>
        <div className={styles.row}>
          <dt>Discount on MRP</dt>
          <dd className={styles.saving}>{formatINR(-productDiscount)}</dd>
        </div>
        <div className={styles.row}>
          <dt>
            Coupon discount
            {coupon && <span className={styles.code}>{coupon.code}</span>}
          </dt>
          <dd className={coupon ? styles.saving : styles.muted}>
            {coupon ? formatINR(-coupon.discount) : 'None applied'}
          </dd>
        </div>
        <div className={styles.row}>
          <dt>Delivery fee</dt>
          <dd>
            {deliveryFee === 0 ? (
              <>
                <s className={styles.muted}>{formatINR(DELIVERY_FEE)}</s>{' '}
                <span className={styles.saving}>Free</span>
              </>
            ) : (
              formatINR(deliveryFee)
            )}
          </dd>
        </div>
        <div className={`${styles.row} ${styles.total}`}>
          <dt>{totalLabel}</dt>
          <dd>{formatINR(payable)}</dd>
        </div>
      </dl>
      {savings > 0 && (
        <p className={styles.savings}>
          You’re saving <strong>{formatINR(savings)}</strong> on this order
        </p>
      )}
    </section>
  )
}
