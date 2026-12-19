import { Link } from 'react-router-dom'

// Temporary stand-in for screens that are not built yet.
export function Placeholder({ title }: { title: string }) {
  return (
    <section style={{ display: 'grid', gap: 16, padding: '40px 0' }}>
      <h1 style={{ fontSize: '2.5rem' }}>{title}</h1>
      <p>This screen is being built next.</p>
      <Link to="/" className="btn" style={{ justifySelf: 'start' }}>
        Back to snacks
      </Link>
    </section>
  )
}
