import { useEffect, useRef, useState } from 'react'
import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router-dom'
import { useItemCount } from '../store/bag'
import { BagIcon } from './icons'
import { Toaster } from './Toaster'
import styles from './Layout.module.css'

const OFFERS = [
  'Free delivery on bags of ₹999 or more',
  'PEHLIBITE: ₹100 off your first bag',
  'Fresh batches fried every Tuesday and Friday',
  'TEEKHA15: 15% off above ₹999',
  'Packed by hand in small kitchens across India',
]

export function Layout() {
  return (
    <div className={styles.shell}>
      <a className={styles.skip} href="#main">
        Skip to content
      </a>
      <Header />
      <section className={styles.ticker} aria-label="Current offers">
        <p className="visually-hidden">{OFFERS.join('. ')}</p>
        <div className={styles.tickerTrack} aria-hidden="true">
          {[...OFFERS, ...OFFERS].map((offer, i) => (
            <span key={i}>
              {offer} <b>✦</b>
            </span>
          ))}
        </div>
      </section>
      <main id="main" className={styles.main} tabIndex={-1}>
        <Outlet />
      </main>
      <footer className={styles.footer}>
        Made with <span aria-label="love">❤️</span> by Shivanshu Tiwari
      </footer>
      <Toaster />
      <ScrollRestoration />
    </div>
  )
}

function Header() {
  const count = useItemCount()
  const { pathname } = useLocation()
  const bump = useBump(count)

  return (
    <header className={styles.header}>
      <div className={styles.headerInner}>
        <Link to="/" className={styles.logo}>
          <span className={styles.logoWord}>
            Chatpata<span className={styles.logoDot}>.</span>
            <span className="visually-hidden"> All snacks</span>
          </span>
          <span className={`${styles.logoHindi} hindi`} aria-hidden="true">
            चटपटा
          </span>
        </Link>
        <p className={styles.tagline}>Regional snacks, straight from the source</p>
        <Link
          to="/bag"
          className={styles.bag}
          aria-current={pathname === '/bag' ? 'page' : undefined}
        >
          <BagIcon />
          <span className={styles.bagLabel}>Bag</span>
          {/* The visible label and count are the link's name: "Bag 4 items". */}
          <span className={`${styles.count} ${bump ? styles.bump : ''}`}>
            {count}
            <span className="visually-hidden"> {count === 1 ? 'item' : 'items'}</span>
          </span>
        </Link>
      </div>
    </header>
  )
}

/** True for a moment after the value goes up, to replay the badge animation. */
function useBump(value: number) {
  const [bump, setBump] = useState(false)
  const previous = useRef(value)
  useEffect(() => {
    if (value > previous.current) {
      setBump(true)
      const t = setTimeout(() => setBump(false), 450)
      previous.current = value
      return () => clearTimeout(t)
    }
    previous.current = value
  }, [value])
  return bump
}
