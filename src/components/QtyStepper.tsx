import { MinusIcon, PlusIcon } from './icons'
import styles from './QtyStepper.module.css'

interface Props {
  value: number
  min?: number
  max: number
  onChange: (next: number) => void
  /** What is being counted, read out to screen readers, e.g. "Kaju Katli 250 g". */
  itemLabel: string
  size?: 'sm' | 'md'
}

export function QtyStepper({ value, min = 1, max, onChange, itemLabel, size = 'md' }: Props) {
  return (
    <div className={`${styles.stepper} ${size === 'sm' ? styles.sm : ''}`} role="group" aria-label={`Quantity of ${itemLabel}`}>
      <button
        type="button"
        className={styles.btn}
        onClick={() => onChange(value - 1)}
        disabled={value <= min}
        aria-label={`Decrease quantity of ${itemLabel}`}
      >
        <MinusIcon size={16} />
      </button>
      <output className={styles.value} aria-live="polite" aria-label={`${value} ${itemLabel}`}>
        {value}
      </output>
      <button
        type="button"
        className={styles.btn}
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label={`Increase quantity of ${itemLabel}`}
      >
        <PlusIcon size={16} />
      </button>
    </div>
  )
}
