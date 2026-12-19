import { useEffect, useRef } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { PacketArt } from '../components/PacketArt'
import { PriceSummary } from '../components/PriceSummary'
import { findProduct } from '../data/products'
import { formatAddress, formatPlacedAt, formatSlotDate, receiptText, type Order } from '../domain/checkout'
import { formatINR } from '../domain/money'
import { useBag } from '../store/bag'
import { useCheckout } from '../store/checkout'
import { useToast } from '../store/toast'
import styles from './Success.module.css'

export function Success() {
  const { orderId } = useParams()
  const order = useCheckout((s) => s.lastOrder)
  const clearBag = useBag((s) => s.clear)
  const navigate = useNavigate()
  const showToast = useToast((s) => s.show)
  const headingRef = useRef<HTMLHeadingElement>(null)

  // Screen reader users land on the confirmation, not at the top of the page.
  useEffect(() => headingRef.current?.focus(), [])

  if (!order || order.id !== orderId) return <OrderNotFound orderId={orderId} />

  const cod = order.method === 'cod'

  function continueShopping() {
    clearBag()
    navigate('/')
  }

  async function share(o: Order) {
    const text = receiptText(o, formatINR)
    try {
      if (navigator.share) {
        await navigator.share({ title: `Chatpata order ${o.id}`, text })
        return
      }
      await navigator.clipboard.writeText(text)
      showToast('Receipt copied')
    } catch (err) {
      // Closing the share sheet is not an error worth showing.
      if ((err as Error).name !== 'AbortError') showToast('Couldn’t share the receipt. Try Download instead.')
    }
  }

  function download(o: Order) {
    const blob = new Blob([receiptText(o, formatINR)], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `chatpata-${o.id}.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className={styles.page}>
      <section className={styles.hero} aria-labelledby="success-title">
        <Celebration />
        <p className="eyebrow">Step 3 of 3 · Done</p>
        <h1 id="success-title" ref={headingRef} tabIndex={-1} className={styles.title}>
          {cod ? 'Order placed!' : 'Paid. It’s on its way!'}
        </h1>
        <p className={styles.lede}>
          {cod ? (
            <>
              Keep <strong>{formatINR(order.totals.payable)}</strong> ready for the delivery partner.
            </>
          ) : (
            <>Your snacks are being packed fresh. We’ll send updates to {order.address.phone.slice(0, 5)} {order.address.phone.slice(5)}.</>
          )}
        </p>
        <button type="button" className="btn btn-primary btn-lg" onClick={continueShopping}>
          Continue shopping
        </button>
      </section>

      <div className={styles.layout}>
        <div className={styles.main}>
          <section className={styles.card} aria-labelledby="facts-title">
            <h2 id="facts-title" className="visually-hidden">
              Order details
            </h2>
            <dl className={styles.facts}>
              <div>
                <dt>Order ID</dt>
                <dd className={styles.mono}>{order.id}</dd>
              </div>
              <div>
                <dt>{cod ? 'To pay on delivery' : 'Amount paid'}</dt>
                <dd className={styles.mono}>{formatINR(order.totals.payable)}</dd>
              </div>
              <div>
                <dt>Payment</dt>
                <dd>{order.methodLabel}</dd>
              </div>
              <div>
                <dt>Placed on</dt>
                <dd>{formatPlacedAt(order)}</dd>
              </div>
            </dl>
          </section>

          <section className={`${styles.card} ${styles.delivery}`} aria-labelledby="delivery-title">
            <h2 id="delivery-title" className={styles.cardTitle}>
              Arriving {formatSlotDate(order.slot)}
            </h2>
            <p className={styles.window}>{order.slot.window}</p>
            <Timeline />
            <p className={styles.address}>
              <strong>{order.address.name}</strong> · {formatAddress(order.address)}
            </p>
          </section>

          <section className={styles.card} aria-labelledby="ordered-title">
            <h2 id="ordered-title" className={styles.cardTitle}>
              What’s coming ({order.totals.itemCount} {order.totals.itemCount === 1 ? 'item' : 'items'})
            </h2>
            <ul className={styles.items}>
              {order.items.map((item) => {
                const product = findProduct(item.productId)
                return (
                  <li key={`${item.productId}-${item.variant}`} className={styles.item}>
                    {product && (
                      <PacketArt art={product.art} brand={product.brand} name={product.name} className={styles.thumb} />
                    )}
                    <span className={styles.itemName}>
                      {item.name}
                      <span className={styles.itemMeta}>
                        {item.brand} · {item.variant} × {item.qty}
                      </span>
                    </span>
                    <span className={styles.mono}>{formatINR(item.lineTotal)}</span>
                  </li>
                )
              })}
            </ul>
          </section>
        </div>

        <aside className={styles.side}>
          <PriceSummary totals={order.totals} title="Bill" totalLabel={cod ? 'To pay on delivery' : 'Amount paid'} />
          <div className={styles.receipt}>
            <button type="button" className="btn btn-block" onClick={() => download(order)}>
              Download receipt
            </button>
            <button type="button" className="btn btn-block" onClick={() => share(order)}>
              Share receipt
            </button>
          </div>
        </aside>
      </div>
    </div>
  )
}

/** A stamp thumps down while snack bits burst out around it. */
function Celebration() {
  const bits = ['chilli', 'star', 'dot', 'chilli', 'dot', 'star', 'dot', 'chilli', 'star', 'dot', 'chilli', 'dot']
  return (
    <div className={styles.celebrate} aria-hidden="true">
      {bits.map((kind, i) => (
        <span
          key={i}
          className={`${styles.bit} ${styles[kind]}`}
          style={{ '--angle': `${(360 / bits.length) * i}deg`, '--delay': `${(i % 4) * 40}ms` } as React.CSSProperties}
        />
      ))}
      <svg viewBox="0 0 120 120" className={styles.stamp}>
        <circle cx="60" cy="60" r="54" fill="#2c6a4c" stroke="#1b1410" strokeWidth="4" />
        <circle cx="60" cy="60" r="44" fill="none" stroke="#fffaf0" strokeWidth="2" strokeDasharray="4 5" />
        <path d="M38 62 L53 77 L84 45" fill="none" stroke="#fffaf0" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" className={styles.tick} />
      </svg>
    </div>
  )
}

function Timeline() {
  const steps = ['Order placed', 'Packed fresh', 'Out for delivery', 'Delivered']
  return (
    <ol className={styles.timeline} aria-label="Order progress">
      {steps.map((s, i) => (
        <li key={s} className={i === 0 ? styles.done : undefined} aria-current={i === 0 ? 'step' : undefined}>
          {s}
        </li>
      ))}
    </ol>
  )
}

function OrderNotFound({ orderId }: { orderId?: string }) {
  return (
    <section className={styles.notFound} aria-labelledby="nf-title">
      <p className="eyebrow">Order {orderId}</p>
      <h1 id="nf-title" className={styles.title}>
        We can’t show this order.
      </h1>
      <p className={styles.lede}>
        This page only shows the most recent order placed in this browser.
      </p>
      <Link to="/" className="btn btn-dark btn-lg">
        Back to the shop
      </Link>
    </section>
  )
}
