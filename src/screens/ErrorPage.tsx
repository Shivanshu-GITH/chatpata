import { isRouteErrorResponse, useRouteError } from 'react-router-dom'
import styles from './ErrorPage.module.css'

/**
 * Shown instead of the app when a screen throws while rendering. It sits
 * outside the layout on purpose, so it still works if the layout itself broke.
 */
export function ErrorPage() {
  const error = useRouteError()
  console.error(error)

  const detail = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : null

  function resetAndReload() {
    // Saved data that no longer fits the app is the most likely cause, so offer a clean start.
    localStorage.removeItem('chatpata-bag')
    localStorage.removeItem('chatpata-checkout')
    window.location.assign('/')
  }

  return (
    <main className={styles.page}>
      <div className={styles.card} role="alert">
        <p className={styles.mark} aria-hidden="true">
          ¯\_(ツ)_/¯
        </p>
        <h1 className={styles.title}>Something spilled.</h1>
        <p className={styles.text}>
          This page hit an error and couldn’t load. Reloading usually fixes it. If it keeps happening, clearing your
          saved bag will give you a fresh start.
        </p>
        <div className={styles.actions}>
          <button type="button" className="btn btn-primary btn-lg" onClick={() => window.location.reload()}>
            Reload the page
          </button>
          <button type="button" className="btn btn-lg" onClick={resetAndReload}>
            Clear saved bag and start over
          </button>
        </div>
        {detail && (
          <details className={styles.details}>
            <summary>Technical details</summary>
            <code>{detail}</code>
          </details>
        )}
      </div>
    </main>
  )
}
