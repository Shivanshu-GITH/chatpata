import { Link } from 'react-router-dom'

export function NotFound() {
  return (
    <section style={{ display: 'grid', gap: 16, padding: '40px 0', justifyItems: 'start' }}>
      <p className="eyebrow">Error 404</p>
      <h1 style={{ fontSize: 'clamp(2.4rem, 8vw, 4rem)', fontStretch: '75%' }}>This page got eaten.</h1>
      <p>The link may be old, or someone finished the last packet.</p>
      <Link to="/" className="btn btn-dark">
        Back to snacks
      </Link>
    </section>
  )
}
