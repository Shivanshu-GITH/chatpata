import { useEffect, useRef, useState } from 'react'
import { cardVariant, packetFootnote } from '../domain/catalog'
import { discountPercent, formatINR } from '../domain/money'
import { MAX_QTY } from '../domain/pricing'
import type { Product } from '../domain/types'
import { useBag } from '../store/bag'
import { CloseIcon } from './icons'
import { PacketArt } from './PacketArt'
import { QtyStepper } from './QtyStepper'
import styles from './VariantSheet.module.css'

interface Props {
  product: Product | null
  onClose: () => void
  onAdded: (product: Product, variantLabel: string, qty: number) => void
}

/**
 * Pick a variant and quantity before adding to the bag. Uses the native <dialog>
 * element, which gives us focus trapping, Escape to close and a backdrop for free.
 * Slides up as a bottom sheet on phones and sits centred on larger screens.
 */
export function VariantSheet({ product, onClose, onAdded }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (product && !dialog.open) dialog.showModal()
    if (!product && dialog.open) dialog.close()
  }, [product])

  return (
    <dialog
      ref={ref}
      className={styles.sheet}
      aria-labelledby="variant-sheet-title"
      onClose={onClose}
      // A click on the backdrop lands on the dialog element itself.
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      {product && <SheetBody key={product.id} product={product} onClose={onClose} onAdded={onAdded} />}
    </dialog>
  )
}

function SheetBody({ product, onClose, onAdded }: { product: Product } & Omit<Props, 'product'>) {
  const [variantId, setVariantId] = useState(() => cardVariant(product).id)
  const [qty, setQty] = useState(1)
  const lines = useBag((s) => s.lines)
  const add = useBag((s) => s.add)

  const variant = product.variants.find((v) => v.id === variantId) ?? product.variants[0]
  const already = lines.find((l) => l.productId === product.id && l.variantId === variant.id)?.qty ?? 0
  const room = MAX_QTY - already
  const safeQty = Math.min(qty, Math.max(room, 1))

  function submit(event: React.FormEvent) {
    event.preventDefault()
    if (variant.soldOut || room <= 0) return
    const added = add(product.id, variant.id, safeQty)
    onAdded(product, variant.label, added)
  }

  return (
    <form className={styles.inner} onSubmit={submit}>
      <div className={styles.head}>
        <div className={styles.thumb}>
          <PacketArt art={product.art} brand={product.brand} name={product.name} footnote={packetFootnote(product, variant)} />
        </div>
        <div className={styles.headText}>
          <p className="eyebrow">{product.origin}</p>
          <h2 id="variant-sheet-title" className={styles.title}>
            {product.name}
          </h2>
          <p className={styles.blurb}>{product.blurb}</p>
        </div>
        <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
          <CloseIcon />
        </button>
      </div>

      <fieldset className={styles.options}>
        <legend className={styles.legend}>Choose {product.variantName.toLowerCase()}</legend>
        {product.variants.map((v) => {
          const off = discountPercent(v.price, v.mrp)
          return (
            <label key={v.id} className={`${styles.option} ${v.soldOut ? styles.soldOut : ''}`}>
              <input
                type="radio"
                name="variant"
                value={v.id}
                checked={v.id === variant.id}
                disabled={v.soldOut}
                onChange={() => {
                  setVariantId(v.id)
                  setQty(1)
                }}
              />
              <span className={styles.optionLabel}>{v.label}</span>
              <span className={styles.optionPrice}>
                {v.soldOut ? (
                  'Sold out'
                ) : (
                  <>
                    <b>{formatINR(v.price)}</b> <s>{formatINR(v.mrp)}</s> <em>{off}% off</em>
                  </>
                )}
              </span>
            </label>
          )
        })}
      </fieldset>

      <div className={styles.footer}>
        <QtyStepper
          value={safeQty}
          max={Math.max(room, 1)}
          onChange={setQty}
          itemLabel={`${product.name} ${variant.label}`}
        />
        <button type="submit" className="btn btn-primary btn-lg" disabled={room <= 0 || variant.soldOut}>
          Add to bag · {formatINR(variant.price * safeQty)}
        </button>
      </div>
      {already > 0 && (
        <p className={styles.note}>
          {room > 0
            ? `You already have ${already} in your bag. You can add up to ${room} more.`
            : `You have the maximum of ${MAX_QTY} of this in your bag.`}
        </p>
      )}
    </form>
  )
}
