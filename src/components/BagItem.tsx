import { packetFootnote } from '../domain/catalog'
import { formatINR } from '../domain/money'
import { MAX_QTY, type ResolvedLine } from '../domain/pricing'
import { HeartIcon } from './icons'
import { PacketArt } from './PacketArt'
import { QtyStepper } from './QtyStepper'
import styles from './BagItem.module.css'

interface Props {
  item: ResolvedLine
  onQty: (qty: number) => void
  onVariant: (variantId: string) => void
  onRemove: () => void
  onSaveForLater: () => void
}

export function BagItem({ item, onQty, onVariant, onRemove, onSaveForLater }: Props) {
  const { product, variant, line, lineTotal, lineMrp } = item
  const selectId = `variant-${product.id}-${variant.id}`
  const label = `${product.name}, ${variant.label}`

  return (
    <li className={styles.item}>
      <div className={styles.thumb}>
        <PacketArt art={product.art} brand={product.brand} name={product.name} footnote={packetFootnote(product, variant)} />
      </div>

      <div className={styles.info}>
        <p className={styles.brand}>{product.brand}</p>
        <h3 className={styles.name}>{product.name}</h3>

        <div className={styles.variant}>
          <label htmlFor={selectId}>{product.variantName}</label>
          <select id={selectId} value={variant.id} onChange={(e) => onVariant(e.target.value)}>
            {product.variants.map((v) => (
              <option key={v.id} value={v.id} disabled={v.soldOut}>
                {v.label} · {formatINR(v.price)}
                {v.soldOut ? ' (sold out)' : ''}
              </option>
            ))}
          </select>
        </div>

        <p className={styles.unit}>
          {formatINR(variant.price)} each <s>{formatINR(variant.mrp)}</s>
        </p>
      </div>

      <div className={styles.controls}>
        <QtyStepper value={line.qty} max={MAX_QTY} onChange={onQty} itemLabel={label} size="sm" />
        <p className={styles.lineTotal}>
          <span className="visually-hidden">Line total </span>
          {formatINR(lineTotal)}
          {lineMrp > lineTotal && <s>{formatINR(lineMrp)}</s>}
        </p>
        {line.qty === MAX_QTY && <p className={styles.max}>Max {MAX_QTY} per item</p>}
      </div>

      <div className={styles.actions}>
        <button type="button" className={styles.link} onClick={onSaveForLater}>
          <HeartIcon size={16} /> Save for later<span className="visually-hidden">: {label}</span>
        </button>
        <button type="button" className={`${styles.link} ${styles.remove}`} onClick={onRemove}>
          Remove<span className="visually-hidden">: {label}</span>
        </button>
      </div>
    </li>
  )
}
