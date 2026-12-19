import { useId } from 'react'
import type { Motif, PacketArt as Art, Pattern } from '../domain/types'

// Every product is drawn as a snack pouch instead of using a photo: same shape,
// its own colours, pattern and motif. It scales cleanly and never fails to load.

interface Props {
  art: Art
  brand: string
  name: string
  /** Small print at the bottom of the label, e.g. "Net 200 g". */
  footnote?: string
  className?: string
}

const BODY = 'M22 36 L22 222 Q22 238 38 238 L162 238 Q178 238 178 222 L178 36 Z'

export function PacketArt({ art, brand, name, footnote, className }: Props) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '')
  const lines = splitName(name)

  return (
    <svg viewBox="0 0 200 250" className={className} role="img" aria-label={`${name} by ${brand}, packet`}>
      <defs>
        <clipPath id={`body-${id}`}>
          <path d={BODY} />
        </clipPath>
        <PatternDef id={`pat-${id}`} pattern={art.pattern} ink={art.ink} />
      </defs>

      {/* Shadow, crimped seal, body */}
      <path d={BODY} transform="translate(5 5)" fill="#1b1410" />
      <path d={crimpPath()} fill={art.accent} stroke="#1b1410" strokeWidth="2.5" strokeLinejoin="round" />
      <path d={BODY} fill={art.base} stroke="#1b1410" strokeWidth="2.5" />
      <g clipPath={`url(#body-${id})`}>
        <rect x="0" y="0" width="200" height="250" fill={`url(#pat-${id})`} />
        <rect x="36" y="36" width="12" height="210" fill="#fff" opacity="0.22" />
      </g>

      {/* Motif badge */}
      <circle cx="100" cy="68" r="24" fill="#fffdf6" stroke="#1b1410" strokeWidth="2.5" />
      <g transform="translate(100 68)">
        <MotifShape motif={art.motif} fill={art.accent} />
      </g>

      {/* Label */}
      <rect x="36" y="104" width="128" height="104" rx="10" fill="#fffdf6" stroke="#1b1410" strokeWidth="2.5" />
      <text
        x="100"
        y="124"
        textAnchor="middle"
        fontFamily="var(--font-mono)"
        fontSize={brand.length > 16 ? 7.5 : 9}
        letterSpacing={brand.length > 16 ? 0.6 : 1.2}
        fill="#5c4f45"
      >
        {brand.toUpperCase()}
      </text>
      {lines.map((line, i) => (
        <text
          key={i}
          x="100"
          y={lines.length === 1 ? 160 : 150 + i * 21}
          textAnchor="middle"
          fontFamily="var(--font-display)"
          fontWeight="800"
          fontSize="20"
          style={{ fontStretch: '75%' }}
          fill="#1b1410"
        >
          {line}
        </text>
      ))}
      {footnote && (
        <text x="100" y="198" textAnchor="middle" fontFamily="var(--font-mono)" fontSize="9" fill="#5c4f45">
          {footnote.toUpperCase()}
        </text>
      )}
    </svg>
  )
}

/** Wraps a name onto at most two lines of roughly 12 characters. */
function splitName(name: string): string[] {
  const words = name.split(' ')
  const lines: string[] = []
  for (const word of words) {
    const last = lines[lines.length - 1]
    if (last !== undefined && (last + ' ' + word).length <= 12) lines[lines.length - 1] = `${last} ${word}`
    else lines.push(word)
  }
  if (lines.length <= 2) return lines
  return [lines[0], lines.slice(1).join(' ')]
}

/** A zigzag heat-seal strip across the top of the pouch. */
function crimpPath(): string {
  let d = 'M22 38 L22 24'
  for (let x = 22; x < 178; x += 12) d += ` L${x + 6} 16 L${x + 12} 24`
  return `${d} L178 38 Z`
}

function PatternDef({ id, pattern, ink }: { id: string; pattern: Pattern; ink: string }) {
  const common = { id, patternUnits: 'userSpaceOnUse' as const }
  const o = 0.16
  switch (pattern) {
    case 'dots':
      return (
        <pattern {...common} width="14" height="14">
          <circle cx="4" cy="4" r="2.2" fill={ink} opacity={o} />
          <circle cx="11" cy="11" r="2.2" fill={ink} opacity={o} />
        </pattern>
      )
    case 'stripes':
      return (
        <pattern {...common} width="14" height="14" patternTransform="rotate(45)">
          <rect width="6" height="14" fill={ink} opacity={o} />
        </pattern>
      )
    case 'zigzag':
      return (
        <pattern {...common} width="20" height="12">
          <path d="M0 9 L5 3 L10 9 L15 3 L20 9" fill="none" stroke={ink} strokeWidth="2" opacity={o} />
        </pattern>
      )
    case 'checks':
      return (
        <pattern {...common} width="20" height="20">
          <rect width="10" height="10" fill={ink} opacity={o} />
          <rect x="10" y="10" width="10" height="10" fill={ink} opacity={o} />
        </pattern>
      )
    case 'waves':
      return (
        <pattern {...common} width="20" height="12">
          <path d="M0 6 Q5 0 10 6 T20 6" fill="none" stroke={ink} strokeWidth="2" opacity={o} />
        </pattern>
      )
  }
}

function MotifShape({ motif, fill }: { motif: Motif; fill: string }) {
  const stroke = { stroke: '#1b1410', strokeWidth: 2, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }
  switch (motif) {
    case 'chilli':
      return (
        <g>
          {/* Always chilli red with a green stem, whatever the packet colours. */}
          <path d="M-14 6 C-4 14 10 6 12 -9 C13 -13 9 -14 8 -11 C5 -1 -4 4 -14 2 Z" fill="#c8341f" {...stroke} />
          <path d="M10 -12 L14 -17 M8 -11 L12 -12" fill="none" {...stroke} stroke="#2c6a4c" strokeWidth={3} />
        </g>
      )
    case 'leaf':
      return (
        <g transform="rotate(35)">
          <ellipse rx="9" ry="16" fill={fill} {...stroke} />
          <path d="M0 -14 L0 14" fill="none" {...stroke} />
        </g>
      )
    case 'star':
      return (
        <path
          d="M0 -15 L4.4 -5 L15 -4.6 L6.8 2.4 L9.4 13 L0 7.2 L-9.4 13 L-6.8 2.4 L-15 -4.6 L-4.4 -5 Z"
          fill={fill}
          {...stroke}
        />
      )
    case 'drop':
      return <path d="M0 -16 C7 -6 11 0 11 5 A11 11 0 0 1 -11 5 C-11 0 -7 -6 0 -16 Z" fill={fill} {...stroke} />
    case 'sun':
      return (
        <g>
          {Array.from({ length: 8 }, (_, i) => (
            <path key={i} d="M0 -12 L0 -17" transform={`rotate(${i * 45})`} fill="none" {...stroke} />
          ))}
          <circle r="8" fill={fill} {...stroke} />
        </g>
      )
    case 'flame':
      return (
        <path
          d="M0 -17 C9 -7 13 1 10 9 A10.5 10.5 0 0 1 -10 9 C-12 2 -8 -3 -4 -8 C-3 -3 -1 -1 1 -3 C2 -9 1 -13 0 -17 Z"
          fill={fill}
          {...stroke}
        />
      )
  }
}
