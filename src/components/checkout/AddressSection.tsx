import { useId, useState } from 'react'
import {
  STATES,
  addressErrors,
  formatAddress,
  type Address,
  type AddressErrors,
  type AddressInput,
  type AddressKind,
} from '../../domain/checkout'
import styles from './parts.module.css'

interface Props {
  addresses: Address[]
  selected: Address | null
  onSelect: (id: string) => void
  onAdd: (input: AddressInput) => void
  disabled?: boolean
}

type Mode = 'view' | 'pick' | 'add'

export function AddressSection({ addresses, selected, onSelect, onAdd, disabled }: Props) {
  const [mode, setMode] = useState<Mode>(selected ? 'view' : 'add')

  return (
    <section className={styles.panel} aria-labelledby="address-title">
      <div className={styles.panelHead}>
        <h2 id="address-title" className={styles.panelTitle}>
          <span className={styles.stepNo} aria-hidden="true">1</span> Deliver to
        </h2>
        {mode === 'view' && (
          <button type="button" className="btn" onClick={() => setMode('pick')} disabled={disabled}>
            Change
          </button>
        )}
      </div>

      {mode === 'view' && selected && <AddressCard address={selected} />}

      {mode === 'pick' && (
        <fieldset className={styles.fieldset}>
          <legend className="visually-hidden">Choose a delivery address</legend>
          <ul className={styles.choiceList}>
            {addresses.map((a) => (
              <li key={a.id}>
                <label className={styles.tile}>
                  <input
                    type="radio"
                    name="address"
                    checked={selected?.id === a.id}
                    onChange={() => {
                      onSelect(a.id)
                      setMode('view')
                    }}
                  />
                  <AddressCard address={a} />
                </label>
              </li>
            ))}
          </ul>
          <div className={styles.formActions} style={{ marginTop: 12 }}>
            <button type="button" className="btn" onClick={() => setMode('add')}>
              + Add a new address
            </button>
            {selected && (
              <button type="button" className="btn btn-ghost" onClick={() => setMode('view')}>
                Cancel
              </button>
            )}
          </div>
        </fieldset>
      )}

      {mode === 'add' && (
        <AddressForm
          onCancel={selected ? () => setMode('pick') : undefined}
          onSave={(input) => {
            onAdd(input)
            setMode('view')
          }}
        />
      )}
    </section>
  )
}

function AddressCard({ address }: { address: Address }) {
  return (
    <div className={styles.addressCard}>
      <p className={styles.addressName}>
        {address.name} <span className={styles.kind}>{address.kind}</span>
      </p>
      <p className={styles.addressText}>{formatAddress(address)}</p>
      <p className={styles.mono}>Phone {address.phone.replace(/(\d{5})(\d{5})/, '$1 $2')}</p>
    </div>
  )
}

const EMPTY: AddressInput = { name: '', phone: '', line1: '', line2: '', city: '', state: '', pincode: '', kind: 'Home' }

function AddressForm({ onSave, onCancel }: { onSave: (a: AddressInput) => void; onCancel?: () => void }) {
  const [form, setForm] = useState<AddressInput>(EMPTY)
  const [submitted, setSubmitted] = useState(false)
  const [touched, setTouched] = useState<Partial<Record<keyof AddressInput, boolean>>>({})
  const errors: AddressErrors = addressErrors(form)
  const prefix = useId()

  function update<K extends keyof AddressInput>(key: K, value: AddressInput[K]) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  function shown(key: keyof AddressInput) {
    return (submitted || touched[key]) && errors[key] ? errors[key] : undefined
  }

  function field(key: keyof AddressInput, label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}, full = false) {
    const id = `${prefix}-${key}`
    const error = shown(key)
    return (
      <div className={`${styles.field} ${full ? styles.full : ''}`}>
        <label htmlFor={id}>{label}</label>
        <input
          id={id}
          className={styles.input}
          value={form[key]}
          onChange={(e) => update(key, e.target.value as never)}
          onBlur={() => setTouched((t) => ({ ...t, [key]: true }))}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          {...extra}
        />
        {error && (
          <p id={`${id}-error`} className={styles.error}>
            {error}
          </p>
        )}
      </div>
    )
  }

  const stateError = shown('state')

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        setSubmitted(true)
        if (Object.keys(errors).length === 0) onSave({ ...form, name: form.name.trim(), phone: form.phone.trim() })
      }}
    >
      <div className={styles.grid}>
        {field('name', 'Full name', { autoComplete: 'name' })}
        {field('phone', 'Mobile number', { autoComplete: 'tel-national', inputMode: 'numeric', maxLength: 10 })}
        {field('line1', 'House, flat, building', { autoComplete: 'address-line1' }, true)}
        {field('line2', 'Area, street, landmark (optional)', { autoComplete: 'address-line2' }, true)}
        {field('pincode', 'Pincode', { autoComplete: 'postal-code', inputMode: 'numeric', maxLength: 6 })}
        {field('city', 'City', { autoComplete: 'address-level2' })}
        <div className={`${styles.field} ${styles.full}`}>
          <label htmlFor={`${prefix}-state`}>State</label>
          <select
            id={`${prefix}-state`}
            className={styles.select}
            value={form.state}
            onChange={(e) => update('state', e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, state: true }))}
            aria-invalid={stateError ? true : undefined}
            aria-describedby={stateError ? `${prefix}-state-error` : undefined}
            autoComplete="address-level1"
          >
            <option value="">Choose a state</option>
            {STATES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          {stateError && (
            <p id={`${prefix}-state-error`} className={styles.error}>
              {stateError}
            </p>
          )}
        </div>
        <fieldset className={`${styles.fieldset} ${styles.full}`}>
          <legend className={styles.legend}>Save as</legend>
          <div className={styles.row}>
            {(['Home', 'Work', 'Other'] as AddressKind[]).map((k) => (
              <label key={k} className={styles.chip}>
                <input type="radio" name={`${prefix}-kind`} checked={form.kind === k} onChange={() => update('kind', k)} />
                {k}
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      <div className={styles.formActions} style={{ marginTop: 16 }}>
        <button type="submit" className="btn btn-dark">
          Save and deliver here
        </button>
        {onCancel && (
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}
