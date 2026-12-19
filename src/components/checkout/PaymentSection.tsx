import { useEffect, useId, useRef, useState } from 'react'
import { ALL_BANKS, PAY_METHODS, QUICK_BANKS, SAVED_CARDS, codAvailable, type PayMethod } from '../../domain/checkout'
import { formatINR } from '../../domain/money'
import {
  UPI_APPS,
  cardErrors,
  cvvError,
  detectBrand,
  digitsOnly,
  formatExpiry,
  groupCardNumber,
  maskCard,
  upiIdError,
  type CardBrand,
  type CardInput,
} from '../../domain/payment'
import { COD_LIMIT } from '../../domain/pricing'
import styles from './parts.module.css'

/** A payment the Pay button can go ahead with. */
export interface PaymentReady {
  method: PayMethod
  /** What the mock processor checks, e.g. the UPI ID or card number. Never stored. */
  detail: string
  /** Shown on the success screen, e.g. "Visa •••• 1111". */
  label: string
}

interface Props {
  payable: number
  initialMethod: PayMethod | null
  disabled?: boolean
  onChange: (ready: PaymentReady | null, hint: string) => void
}

const BRAND_LABEL: Record<Exclude<CardBrand, null>, string> = { visa: 'Visa', mastercard: 'Mastercard', rupay: 'RuPay' }
type UpiChoice = (typeof UPI_APPS)[number]['id'] | 'id'
type CardField = keyof CardInput

export function PaymentSection({ payable, initialMethod, disabled, onChange }: Props) {
  const canCod = codAvailable(payable)
  const [method, setMethod] = useState<PayMethod>(() =>
    initialMethod && !(initialMethod === 'cod' && !canCod) ? initialMethod : 'upi',
  )
  // The clock only matters for card expiry; read it once when the form opens.
  const [now] = useState(() => new Date())

  const [upi, setUpi] = useState<UpiChoice | null>(null)
  const [upiId, setUpiId] = useState('')
  const [upiTouched, setUpiTouched] = useState(false)

  const [cardChoice, setCardChoice] = useState<string>(SAVED_CARDS[0]?.id ?? 'new')
  const [savedCvv, setSavedCvv] = useState('')
  const [savedCvvTouched, setSavedCvvTouched] = useState(false)
  const [card, setCard] = useState<CardInput>({ number: '', expiry: '', cvv: '', name: '' })
  const [cardTouched, setCardTouched] = useState<Partial<Record<CardField, boolean>>>({})

  const [bank, setBank] = useState('')

  // COD can disappear if the bag grows past the limit while this screen is open.
  const activeMethod: PayMethod = method === 'cod' && !canCod ? 'upi' : method

  // ---- What is ready, and what is still missing ----
  let ready: PaymentReady | null = null
  let hint = ''
  const errors = cardErrors(card, now)
  const savedCard = SAVED_CARDS.find((c) => c.id === cardChoice)

  if (activeMethod === 'upi') {
    if (upi === 'id') {
      const err = upiIdError(upiId)
      if (err) hint = 'Enter a valid UPI ID to continue.'
      else ready = { method: 'upi', detail: upiId.trim(), label: `UPI · ${upiId.trim().toLowerCase()}` }
    } else if (upi) {
      const app = UPI_APPS.find((a) => a.id === upi)!
      ready = { method: 'upi', detail: app.id, label: `UPI · ${app.label}` }
    } else hint = 'Choose a UPI app or enter your UPI ID.'
  } else if (activeMethod === 'card') {
    if (savedCard) {
      if (cvvError(savedCvv)) hint = 'Enter the CVV of your saved card.'
      else ready = { method: 'card', detail: savedCard.testNumber, label: `${BRAND_LABEL[savedCard.brand]} •••• ${savedCard.last4}` }
    } else if (Object.values(errors).some(Boolean)) hint = 'Finish your card details to continue.'
    else {
      const brand = detectBrand(card.number)!
      ready = { method: 'card', detail: digitsOnly(card.number), label: `${BRAND_LABEL[brand]} ${maskCard(card.number)}` }
    }
  } else if (activeMethod === 'netbanking') {
    if (bank) ready = { method: 'netbanking', detail: bank, label: `Net banking · ${bank}` }
    else hint = 'Choose your bank to continue.'
  } else {
    ready = { method: 'cod', detail: '', label: 'Cash on delivery' }
  }

  // Report upwards only when something meaningful changed: `key` captures
  // everything in `ready` and `hint`. The parent passes a stable onChange.
  const key = ready ? `${ready.method}|${ready.detail}|${ready.label}` : `none|${hint}`
  useEffect(() => {
    onChange(ready, hint)
    // `ready` is a new object every render, so depend on its contents (`key`) instead.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [key, onChange])

  return (
    <section className={styles.panel} aria-labelledby="payment-title">
      <h2 id="payment-title" className={styles.panelTitle}>
        <span className={styles.stepNo} aria-hidden="true">3</span> Payment
      </h2>

      <fieldset className={styles.fieldset} disabled={disabled}>
        <legend className="visually-hidden">Payment method</legend>
        <div className={styles.methods}>
          {PAY_METHODS.map((m) => {
            const off = m.id === 'cod' && !canCod
            return (
              <label key={m.id} className={styles.tile}>
                <input
                  type="radio"
                  name="method"
                  value={m.id}
                  checked={activeMethod === m.id}
                  onChange={() => setMethod(m.id)}
                  disabled={off}
                  aria-describedby={`method-hint-${m.id}`}
                />
                <span className={styles.tileBody}>
                  <span className={styles.tileTitle}>{m.label}</span>
                  <span id={`method-hint-${m.id}`} className={styles.tileHint}>
                    {off ? `Only on orders under ${formatINR(COD_LIMIT)}` : m.hint}
                  </span>
                </span>
              </label>
            )
          })}
        </div>
      </fieldset>

      <fieldset className={`${styles.fieldset} ${styles.methodPanel}`} disabled={disabled}>
        {activeMethod === 'upi' && (
          <UpiPanel
            choice={upi}
            onChoice={setUpi}
            upiId={upiId}
            onUpiId={setUpiId}
            error={upiTouched ? upiIdError(upiId) : null}
            onBlur={() => setUpiTouched(true)}
          />
        )}
        {activeMethod === 'card' && (
          <CardPanel
            choice={cardChoice}
            onChoice={setCardChoice}
            savedCvv={savedCvv}
            onSavedCvv={setSavedCvv}
            savedCvvError={savedCvvTouched ? cvvError(savedCvv) : null}
            onSavedCvvBlur={() => setSavedCvvTouched(true)}
            card={card}
            onCard={setCard}
            errors={errors}
            touched={cardTouched}
            onTouch={(f) => setCardTouched((t) => ({ ...t, [f]: true }))}
          />
        )}
        {activeMethod === 'netbanking' && <BankPanel bank={bank} onBank={setBank} />}
        {activeMethod === 'cod' && (
          <>
            <legend className={styles.legend}>Cash on delivery</legend>
            <p className={styles.tileHint}>
              Pay {formatINR(payable)} in cash or by UPI to the delivery partner. Please keep change handy.
            </p>
          </>
        )}
      </fieldset>

      <p className={styles.note}>
        <strong>Demo checkout.</strong> No real payment is made and card details are never saved. Try card{' '}
        <code>4111 1111 1111 1111</code>, or <code>fail@upi</code> / card <code>4000 0000 0000 0002</code> to see a
        failed payment.
      </p>
    </section>
  )
}

function UpiPanel(props: {
  choice: UpiChoice | null
  onChoice: (c: UpiChoice) => void
  upiId: string
  onUpiId: (v: string) => void
  error: string | null
  onBlur: () => void
}) {
  const id = useId()
  return (
    <>
      <legend className={styles.legend}>Pay by UPI</legend>
      <div className={styles.row}>
        {UPI_APPS.map((app) => (
          <label key={app.id} className={`${styles.tile} ${styles.appTile}`}>
            <input type="radio" name="upi" checked={props.choice === app.id} onChange={() => props.onChoice(app.id)} />
            <span className={styles.tileTitle}>{app.label}</span>
          </label>
        ))}
        <label className={`${styles.tile} ${styles.appTile}`}>
          <input type="radio" name="upi" checked={props.choice === 'id'} onChange={() => props.onChoice('id')} />
          <span className={styles.tileTitle}>Enter UPI ID</span>
        </label>
      </div>
      {props.choice === 'id' && (
        <div className={styles.field}>
          <label htmlFor={id}>UPI ID</label>
          <input
            id={id}
            className={`${styles.input} ${styles.monoInput}`}
            value={props.upiId}
            onChange={(e) => props.onUpiId(e.target.value.replace(/\s/g, ''))}
            onBlur={props.onBlur}
            placeholder="name@okhdfc"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            autoFocus
            aria-invalid={props.error ? true : undefined}
            aria-describedby={props.error ? `${id}-error` : undefined}
          />
          {props.error && (
            <p id={`${id}-error`} className={styles.error}>
              {props.error}
            </p>
          )}
        </div>
      )}
      {props.choice && props.choice !== 'id' && (
        <p className={styles.tileHint}>We’ll send a payment request to your app when you tap Pay.</p>
      )}
    </>
  )
}

function CardPanel(props: {
  choice: string
  onChoice: (id: string) => void
  savedCvv: string
  onSavedCvv: (v: string) => void
  savedCvvError: string | null
  onSavedCvvBlur: () => void
  card: CardInput
  onCard: (c: CardInput) => void
  errors: Record<CardField, string | null>
  touched: Partial<Record<CardField, boolean>>
  onTouch: (f: CardField) => void
}) {
  const prefix = useId()
  const expiryRef = useRef<HTMLInputElement>(null)
  const cvvRef = useRef<HTMLInputElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const { card, errors, touched } = props
  const brand = detectBrand(card.number)

  function set(field: CardField, value: string) {
    props.onCard({ ...card, [field]: value })
  }

  // Move to the next box once one is complete, so the whole card can be typed in one go.
  function advance(field: CardField, value: string) {
    if (field === 'number' && digitsOnly(value).length === 16) expiryRef.current?.focus()
    if (field === 'expiry' && digitsOnly(value).length === 4) cvvRef.current?.focus()
    if (field === 'cvv' && digitsOnly(value).length === 3) nameRef.current?.focus()
  }

  function input(field: CardField, label: string, attrs: React.InputHTMLAttributes<HTMLInputElement>, format: (v: string) => string, ref?: React.Ref<HTMLInputElement>) {
    const id = `${prefix}-${field}`
    const error = touched[field] ? errors[field] : null
    return (
      <div className={`${styles.field} ${field === 'number' || field === 'name' ? styles.full : ''}`}>
        <label htmlFor={id}>{label}</label>
        <div className={field === 'number' ? styles.inputWrap : undefined}>
          <input
            id={id}
            ref={ref}
            className={`${styles.input} ${field === 'name' ? '' : styles.monoInput}`}
            value={card[field]}
            onChange={(e) => {
              const v = format(e.target.value)
              set(field, v)
              advance(field, v)
            }}
            onBlur={() => props.onTouch(field)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-error` : undefined}
            {...attrs}
          />
          {field === 'number' && brand && (
            <span className={styles.brand} aria-live="polite">
              {BRAND_LABEL[brand]}
            </span>
          )}
        </div>
        {error && (
          <p id={`${id}-error`} className={styles.error}>
            {error}
          </p>
        )}
      </div>
    )
  }

  return (
    <>
      <legend className={styles.legend}>Pay by card</legend>
      <ul className={styles.choiceList}>
        {SAVED_CARDS.map((c) => (
          <li key={c.id}>
            <label className={styles.tile}>
              <input type="radio" name="card" checked={props.choice === c.id} onChange={() => props.onChoice(c.id)} />
              <span className={styles.tileBody}>
                <span className={styles.tileTitle}>
                  {BRAND_LABEL[c.brand]} •••• {c.last4}
                </span>
                <span className={styles.tileHint}>
                  {c.name} · Expires {c.expiry}
                </span>
              </span>
            </label>
          </li>
        ))}
        <li>
          <label className={styles.tile}>
            <input type="radio" name="card" checked={props.choice === 'new'} onChange={() => props.onChoice('new')} />
            <span className={styles.tileTitle}>Use a new card</span>
          </label>
        </li>
      </ul>

      {props.choice !== 'new' ? (
        <div className={styles.field} style={{ maxWidth: 200 }}>
          <label htmlFor={`${prefix}-saved-cvv`}>CVV</label>
          <input
            id={`${prefix}-saved-cvv`}
            className={`${styles.input} ${styles.monoInput}`}
            type="password"
            inputMode="numeric"
            autoComplete="cc-csc"
            maxLength={3}
            value={props.savedCvv}
            onChange={(e) => props.onSavedCvv(digitsOnly(e.target.value).slice(0, 3))}
            onBlur={props.onSavedCvvBlur}
            aria-invalid={props.savedCvvError ? true : undefined}
            aria-describedby={props.savedCvvError ? `${prefix}-saved-cvv-error` : undefined}
          />
          {props.savedCvvError && (
            <p id={`${prefix}-saved-cvv-error`} className={styles.error}>
              {props.savedCvvError}
            </p>
          )}
        </div>
      ) : (
        <div className={styles.grid}>
          {input('number', 'Card number', { inputMode: 'numeric', autoComplete: 'cc-number', placeholder: '1234 5678 9012 3456', maxLength: 19 }, groupCardNumber)}
          {input('expiry', 'Expiry (MM/YY)', { inputMode: 'numeric', autoComplete: 'cc-exp', placeholder: 'MM/YY', maxLength: 5 }, formatExpiry, expiryRef)}
          {input('cvv', 'CVV', { inputMode: 'numeric', autoComplete: 'cc-csc', type: 'password', maxLength: 3 }, (v) => digitsOnly(v).slice(0, 3), cvvRef)}
          {input('name', 'Name on card', { autoComplete: 'cc-name', autoCapitalize: 'characters' }, (v) => v.toUpperCase(), nameRef)}
        </div>
      )}
    </>
  )
}

function BankPanel({ bank, onBank }: { bank: string; onBank: (b: string) => void }) {
  const id = useId()
  return (
    <>
      <legend className={styles.legend}>Pay by net banking</legend>
      <div className={styles.row} role="radiogroup" aria-label="Popular banks">
        {QUICK_BANKS.map((b) => (
          <label key={b} className={styles.chip}>
            <input type="radio" name="bank" checked={bank === b} onChange={() => onBank(b)} />
            {b}
          </label>
        ))}
      </div>
      <div className={styles.field}>
        <label htmlFor={id}>Or pick from all banks</label>
        <select id={id} className={styles.select} value={bank} onChange={(e) => onBank(e.target.value)}>
          <option value="">Choose your bank</option>
          {ALL_BANKS.map((b) => (
            <option key={b}>{b}</option>
          ))}
        </select>
      </div>
    </>
  )
}
