import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { fetchProducts, getCachedProducts } from '../data/api'
import { CATEGORIES } from '../data/products'
import { SORT_OPTIONS, countByCategory, isCategoryId, isSortKey, queryProducts } from '../domain/catalog'
import type { Product } from '../domain/types'
import { CloseIcon, SearchIcon } from '../components/icons'
import { ProductCard, ProductCardSkeleton } from '../components/ProductCard'
import { VariantSheet } from '../components/VariantSheet'
import { useBag } from '../store/bag'
import { useToast } from '../store/toast'
import styles from './Listing.module.css'

export function Listing() {
  const [products, setProducts] = useState<Product[] | null>(getCachedProducts)
  const [picking, setPicking] = useState<Product | null>(null)
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const lines = useBag((s) => s.lines)
  const wishlist = useBag((s) => s.wishlist)
  const toggleWishlist = useBag((s) => s.toggleWishlist)
  const showToast = useToast((s) => s.show)

  // Filters live in the URL, so they survive a refresh and can be shared.
  const rawCategory = params.get('cat')
  const rawSort = params.get('sort')
  const category = isCategoryId(rawCategory) ? rawCategory : null
  const sort = isSortKey(rawSort) ? rawSort : 'popular'
  const search = params.get('q') ?? ''

  useEffect(() => {
    if (products) return
    let active = true
    fetchProducts().then((list) => active && setProducts(list))
    return () => {
      active = false
    }
  }, [products])

  const visible = useMemo(
    () => (products ? queryProducts(products, { category, search, sort }) : []),
    [products, category, search, sort],
  )
  const counts = useMemo(() => countByCategory(products ?? [], search), [products, search])

  const inBagById = useMemo(() => {
    const map = new Map<string, number>()
    for (const l of lines) map.set(l.productId, (map.get(l.productId) ?? 0) + l.qty)
    return map
  }, [lines])

  function updateParam(key: string, value: string | null) {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value) next.set(key, value)
        else next.delete(key)
        return next
      },
      { replace: true },
    )
  }

  function clearFilters() {
    setParams({}, { replace: true })
  }

  return (
    <div className={styles.page}>
      <section className={styles.hero} aria-labelledby="listing-title">
        <p className="eyebrow">The snack counter · Issue 01</p>
        <h1 id="listing-title" className={styles.title}>
          Snacks worth a <span className={styles.highlight}>train ride</span>, delivered.
        </h1>
        <p className={styles.lede}>
          Bhujia from Bikaner, chips from Kozhikode, katli from Chandni Chowk. Each one comes from the town
          that made it famous.
        </p>
      </section>

      <section className={styles.controls} aria-label="Search, filter and sort">
        <div className={styles.searchRow}>
          <label className={styles.search}>
            <span className="visually-hidden">Search snacks</span>
            <SearchIcon size={20} />
            <input
              type="search"
              value={search}
              onChange={(e) => updateParam('q', e.target.value)}
              placeholder="Search bhujia, Kolkata, mithai…"
              autoComplete="off"
            />
            {search && (
              <button type="button" onClick={() => updateParam('q', null)} aria-label="Clear search">
                <CloseIcon size={18} />
              </button>
            )}
          </label>
          <label className={styles.sort}>
            <span className={styles.sortLabel}>Sort</span>
            <select value={sort} onChange={(e) => updateParam('sort', e.target.value === 'popular' ? null : e.target.value)}>
              {SORT_OPTIONS.map((o) => (
                <option key={o.key} value={o.key}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className={styles.chips} role="group" aria-label="Filter by category">
          <button
            type="button"
            className={styles.chip}
            aria-pressed={category === null}
            onClick={() => updateParam('cat', null)}
          >
            All <span className={styles.chipCount}>{counts.all}</span>
          </button>
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              className={styles.chip}
              aria-pressed={category === c.id}
              onClick={() => updateParam('cat', category === c.id ? null : c.id)}
            >
              <span className="hindi" aria-hidden="true">
                {c.hindi}
              </span>
              {c.label} <span className={styles.chipCount}>{counts[c.id]}</span>
            </button>
          ))}
        </div>
      </section>

      <h2 className="visually-hidden">Snacks</h2>
      <p className={styles.resultCount} aria-live="polite">
        {products === null ? 'Loading snacks…' : `${visible.length} ${visible.length === 1 ? 'snack' : 'snacks'}`}
      </p>

      {products === null ? (
        <div className={styles.grid} aria-busy="true">
          {Array.from({ length: 8 }, (_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className={styles.empty}>
          <p className={styles.emptyArt} aria-hidden="true">
            ¯\_(ツ)_/¯
          </p>
          <h2>Nothing on this shelf.</h2>
          <p>
            {search ? (
              <>
                No snacks match “{search}”{category ? ' in this category' : ''}. Try a town, a brand or just
                “spicy”.
              </>
            ) : (
              'No snacks in this category right now.'
            )}
          </p>
          <button type="button" className="btn btn-dark" onClick={clearFilters}>
            Show all snacks
          </button>
        </div>
      ) : (
        <ul className={styles.grid}>
          {visible.map((p) => (
            <li key={p.id}>
              <ProductCard
                product={p}
                inBag={inBagById.get(p.id) ?? 0}
                wishlisted={wishlist.includes(p.id)}
                onAdd={setPicking}
                onToggleWishlist={(product) => {
                  const adding = !wishlist.includes(product.id)
                  toggleWishlist(product.id)
                  showToast(adding ? `Saved ${product.name} to your wishlist` : `Removed ${product.name} from your wishlist`)
                }}
              />
            </li>
          ))}
        </ul>
      )}

      <VariantSheet
        product={picking}
        onClose={() => setPicking(null)}
        onAdded={(product, variantLabel, qty) => {
          setPicking(null)
          showToast(`Added ${qty} × ${product.name}, ${variantLabel}`, {
            label: 'View bag',
            onClick: () => navigate('/bag'),
          })
        }}
      />
    </div>
  )
}
