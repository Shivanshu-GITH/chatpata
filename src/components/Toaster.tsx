import { useToast } from '../store/toast'
import { CloseIcon } from './icons'
import styles from './Toaster.module.css'

/** Shows the current toast. The live region is always mounted so screen readers announce changes. */
export function Toaster() {
  const toast = useToast((s) => s.toast)
  const dismiss = useToast((s) => s.dismiss)

  return (
    <div className={styles.region} role="status" aria-live="polite">
      {toast && (
        <div key={toast.id} className={styles.toast}>
          <span className={styles.message}>{toast.message}</span>
          {toast.action && (
            <button
              type="button"
              className={styles.action}
              onClick={() => {
                toast.action?.onClick()
                dismiss()
              }}
            >
              {toast.action.label}
            </button>
          )}
          <button type="button" className={styles.close} onClick={dismiss} aria-label="Dismiss message">
            <CloseIcon size={18} />
          </button>
        </div>
      )}
    </div>
  )
}
