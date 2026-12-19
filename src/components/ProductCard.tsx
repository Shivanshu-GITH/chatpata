import { cardVariant, isSoldOut, packetFootnote } from '../domain/catalog'
import { discountPercent, formatINR } from '../domain/money'
import type { Product } from '../domain/types'
import { HeartIcon, PlusIcon, StarIcon } from './icons'
import { PacketArt } from './PacketArt'
import styles from './ProductCard.module.css'

interface Props {
  product: Product
  /** How many of this product (all variants) are already in the bag. */
  inBag: number
  wishlisted: boolean
  onAdd: (product: Product) => void
  onToggleWishlist: (product: Product) => void
}

export function ProductCard({ product, inBag, wishlisted, onAdd, onToggleWishlist }: Props) {
  const variant = cardVariant(product)
  const off = discountPercent(variant.price, variant.mrp)
  const soldOut = isSoldOut(product)
  const headingId = `product-${product.id}`

  return (
    <article className={styles.card} aria-labelledby={headingId}>
      <div className={styles.art}>
        <PacketArt art={product.art} brand={product.brand} name={product.name} footnote={packetFootnote(product, variant)} />
        {off > 0 && (
          <span className={styles.stamp} aria-hidden="true">
            {off}%<small>off</small>
          </span>
        )}
        <button
          type="button"
          className={`${styles.wish} ${wishlisted ? styles.wished : ''}`}
          onClick={() => onToggleWishlist(product)}
          aria-pressed={wishlisted}
          aria-label={`${wishlisted ? 'Remove' : 'Save'} ${product.name} ${wishlisted ? 'from' : 'to'} wishlist`}
        >
          <HeartIcon size={20} filled={wishlisted} />
        </button>
      </div>

      <div className={styles.body}>
        <p className={styles.brand}>{product.brand}</p>
        <h3 id={headingId} className={styles.name}>
          {product.name}
        </h3>
        <p className={styles.meta}>
          <span>{variant.label}</span>
          <span aria-hidden="true">·</span>
          <span className={styles.rating}>
            <StarIcon size={13} />
            <span className="visually-hidden">Rated </span>
            {product.rating.toFixed(1)}
            <span className="visually-hidden"> out of 5</span>
          </span>
        </p>

        <p className={styles.price}>
          <strong>{formatINR(variant.price)}</strong>
          <s>
            <span className="visually-hidden">MRP </span>
            {formatINR(variant.mrp)}
          </s>
          <span className={styles.off}>{off}% off</span>
        </p>

        <div className={styles.actions}>
          <button
            type="button"
            className={`btn ${soldOut ? '' : 'btn-dark'} ${styles.add}`}
            onClick={() => onAdd(product)}
            disabled={soldOut}
            aria-label={soldOut ? `${product.name} is sold out` : `Add ${product.name} to bag`}
          >
            {soldOut ? (
              'Sold out'
            ) : (
              <>
                <PlusIcon size={16} /> Add
              </>
            )}
          </button>
          {inBag > 0 && (
            <span className={styles.inBag}>
              {inBag} in bag
            </span>
          )}
        </div>
      </div>
    </article>
  )
}

export function ProductCardSkeleton() {
  return (
    <div className={`${styles.card} ${styles.skeleton}`} aria-hidden="true">
      <div className={styles.art}>
        <div className={styles.shimmerArt} />
      </div>
      <div className={styles.body}>
        <div className={styles.shimmerLine} style={{ width: '40%' }} />
        <div className={styles.shimmerLine} style={{ width: '80%', height: 20 }} />
        <div className={styles.shimmerLine} style={{ width: '55%' }} />
        <div className={styles.shimmerLine} style={{ width: '35%', height: 44, borderRadius: 999 }} />
      </div>
    </div>
  )
}
