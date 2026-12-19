import type { Slot } from '../../domain/checkout'
import styles from './parts.module.css'

interface Props {
  slots: Slot[]
  selectedId: string
  onSelect: (id: string) => void
  disabled?: boolean
}

export function SlotPicker({ slots, selectedId, onSelect, disabled }: Props) {
  const days = [...new Set(slots.map((s) => s.date))]

  return (
    <section className={styles.panel} aria-labelledby="slot-title">
      <h2 id="slot-title" className={styles.panelTitle}>
        <span className={styles.stepNo} aria-hidden="true">2</span> Delivery slot
      </h2>
      <fieldset className={styles.fieldset} disabled={disabled}>
        <legend className="visually-hidden">Choose a delivery slot</legend>
        <div className={styles.slotDays}>
          {days.map((date) => {
            const daySlots = slots.filter((s) => s.date === date)
            return (
              <div key={date} className={styles.slotDay}>
                <p className={styles.slotDayLabel} aria-hidden="true">
                  {daySlots[0].dayLabel}
                </p>
                <div className={styles.row}>
                  {daySlots.map((s) => (
                    <label key={s.id} className={styles.chip}>
                      <input
                        type="radio"
                        name="slot"
                        checked={s.id === selectedId}
                        onChange={() => onSelect(s.id)}
                        aria-label={`${s.dayLabel}, ${s.window}`}
                      />
                      {s.window}
                    </label>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </fieldset>
    </section>
  )
}
