import { useCallback, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { AddressSection } from '../components/checkout/AddressSection'
import { PaymentSection, type PaymentReady } from '../components/checkout/PaymentSection'
import { SlotPicker } from '../components/checkout/SlotPicker'
import { PacketArt } from '../components/PacketArt'
import { PriceSummary } from '../components/PriceSummary'
import { buildOrder, deliverySlots } from '../domain/checkout'
import { formatINR } from '../domain/money'
import { mockCharge } from '../domain/payment'
import { useBag, useTotals } from '../store/bag'
import { useCheckout } from '../store/checkout'
import styles from './Checkout.module.css'

type Status = 'idle' | 'processing' | 'failed' | 'done'

export function Checkout() {
  const totals = useTotals()
  const clearBag = useBag((s) => s.clear)
  const { addresses, addressId, slotId, lastMethod, addAddress, selectAddress, selectSlot, setLastMethod, placeOrder } =
    useCheckout()
  const navigate = useNavigate()

  const [now] = useState(() => new Date())
  const slots = useMemo(() => deliverySlots(now), [now])
  const slot = slots.find((s) => s.id === slotId) ?? slots[0]
  const address = addresses.find((a) => a.id === addressId) ?? addresses[0] ?? null

  const [payment, setPayment] = useState<{ ready: PaymentReady | null; hint: string }>({ ready: null, hint: '' })
  const [status, setStatus] = useState<Status>('idle')
  const [failure, setFailure] = useState<string | null>(null)
  const onPaymentChange = useCallback((ready: PaymentReady | null, hint: string) => {
    setPayment({ ready, hint })
    // A new payment choice means the old failure message no longer applies.
    setFailure(null)
  }, [])
  const [summaryOpen, setSummaryOpen] = useState(false)
  // A ref, not state, so two taps in the same frame can't both start a payment.
  const paying = useRef(false)

  if (totals.items.length === 0 && status !== 'done') return <Navigate to="/bag" replace />

  const processing = status === 'processing'
  const canPay = Boolean(payment.ready && address) && !processing
  const isCod = payment.ready?.method === 'cod'
  const payLabel = processing
    ? isCod
      ? 'Placing your order…'
      : 'Processing payment…'
    : `${isCod ? 'Place order' : 'Pay'} ${formatINR(totals.payable)}`
  const blocker = !address ? 'Add a delivery address to continue.' : payment.hint

  async function pay() {
    const ready = payment.ready
    if (!ready || !address || paying.current) return
    paying.current = true
    setStatus('processing')
    setFailure(null)
    setLastMethod(ready.method)

    const result = await mockCharge(ready.method, ready.detail, ready.method === 'cod' ? 900 : 1800)
    if (!result.ok) {
      paying.current = false
      setStatus('failed')
      setFailure(result.message)
      return
    }
    const order = buildOrder(totals, ready, address, slot, new Date())
    placeOrder(order)
    setStatus('done')
    clearBag()
    navigate(`/order/${order.id}`, { replace: true })
  }

  const payButton = (className = '') => (
    <button
      type="button"
      className={`btn btn-primary btn-lg ${className}`}
      onClick={pay}
      disabled={!canPay}
      aria-busy={processing || undefined}
      aria-describedby={!canPay && !processing ? 'pay-blocker' : undefined}
    >
      {processing && <span className={styles.spinner} aria-hidden="true" />}
      {payLabel}
    </button>
  )

  return (
    <div className={styles.page}>
      <div className={styles.layout}>
        <div className={styles.main}>
          <header className={styles.head}>
            <Link to="/bag" className={styles.back}>
              ← Back to bag
            </Link>
            <p className="eyebrow">Step 2 of 3 · Checkout</p>
            <h1 className={styles.title}>Almost yours.</h1>
          </header>
          <AddressSection
            addresses={addresses}
            selected={address}
            onSelect={selectAddress}
            onAdd={addAddress}
            disabled={processing}
          />
          <SlotPicker slots={slots} selectedId={slot.id} onSelect={selectSlot} disabled={processing} />
          <PaymentSection
            payable={totals.payable}
            initialMethod={lastMethod}
            disabled={processing}
            onChange={onPaymentChange}
          />
        </div>

        <aside className={styles.side} aria-label="Order summary">
          <section className={styles.items} aria-labelledby="items-title">
            <div className={styles.itemsHead}>
              <h2 id="items-title" className={styles.itemsTitle}>
                Your order
              </h2>
              <Link to="/bag" className={styles.edit}>
                Edit
              </Link>
            </div>
            <ul className={styles.itemList}>
              {totals.items.map(({ product, variant, line, lineTotal }) => (
                <li key={`${product.id}-${variant.id}`} className={styles.item}>
                  <PacketArt art={product.art} brand={product.brand} name={product.name} className={styles.thumb} />
                  <span className={styles.itemName}>
                    {product.name}
                    <span className={styles.itemMeta}>
                      {variant.label} × {line.qty}
                    </span>
                  </span>
                  <span className={styles.itemPrice}>{formatINR(lineTotal)}</span>
                </li>
              ))}
            </ul>
            <p className={styles.eta}>
              Arrives <strong>{slot.dayLabel.toLowerCase() === 'tomorrow' ? 'tomorrow' : slot.dayLabel}</strong>,{' '}
              {slot.window}
            </p>
          </section>

          <PriceSummary totals={totals} />

          <div className={styles.desktopPay}>
            <PayStatus failure={failure} blocker={canPay || processing ? '' : blocker} onRetry={pay} />
            {payButton('btn-block')}
            <p className={styles.secure}>Mock payment · nothing is charged · card details are never stored</p>
          </div>
        </aside>
      </div>

      {/* Phones: the total and Pay button stay on screen while the form scrolls. */}
      <div className={styles.stickyBar}>
        {summaryOpen && (
          <div id="mobile-summary" className={styles.sheet}>
            <PriceSummary totals={totals} />
          </div>
        )}
        <PayStatus failure={failure} blocker="" onRetry={pay} compact />
        <div className={styles.barRow}>
          <button
            type="button"
            className={styles.barTotal}
            onClick={() => setSummaryOpen((o) => !o)}
            aria-expanded={summaryOpen}
            aria-controls="mobile-summary"
          >
            <span className={styles.barAmount}>{formatINR(totals.payable)}</span>
            <span className={styles.barLink}>{summaryOpen ? 'Hide details ▾' : 'View details ▴'}</span>
          </button>
          {payButton()}
        </div>
      </div>
    </div>
  )
}

function PayStatus({
  failure,
  blocker,
  onRetry,
  compact,
}: {
  failure: string | null
  blocker: string
  onRetry: () => void
  compact?: boolean
}) {
  if (failure) {
    return (
      <div className={`${styles.failure} ${compact ? styles.failureCompact : ''}`} role="alert">
        <p>
          <strong>Payment failed.</strong> {failure}
        </p>
        <button type="button" className="btn" onClick={onRetry}>
          Try again
        </button>
      </div>
    )
  }
  if (!blocker) return null
  return (
    <p id="pay-blocker" className={styles.blocker}>
      {blocker}
    </p>
  )
}
