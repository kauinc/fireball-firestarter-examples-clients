import { useCallback, useRef } from 'react'
import {
  getDoofFireball,
  useCfGameState,
} from '../../../shared/fireball/index.js'
import { navigateHome, showHomeButton } from '../../../shared/fireball/homeNavigation.js'
import { CfMessages } from '../../../shared/fireball/messages.js'
import { useT } from '../../../shared/i18n/index.js'
import { useDialogFocus } from '../hooks/useDialogFocus.js'
import { clearCfError } from '../../../shared/fireball/cfGameStore.js'
import './error-dialog.css'

function isPayReject(name) {
  const n = String(name ?? '').toLowerCase()
  return (
    n === CfMessages.WinningPayRejected || n === 'winning_pay_rejected'
  )
}

/**
 * Blocking RGS/CF error dialog — Reload / Home (non-closable, like slot ErrorDialog).
 */
export function ErrorDialogOverlay() {
  const t = useT()
  const { lastError } = useCfGameState()
  const open = Boolean(lastError?.blocking)
  const rootRef = useRef(null)

  useDialogFocus({
    open,
    containerRef: rootRef,
    // Escape must not dismiss — only Reload / Home.
  })

  const onReload = useCallback(() => {
    window.location.reload()
  }, [])

  const onHome = useCallback(() => {
    try {
      navigateHome(getDoofFireball())
    } catch {
      window.location.assign('/')
    }
  }, [])

  if (!lastError) return null

  if (!open) {
    return (
      <div className="error-notice" role="alert">
        <p>{lastError.reason}</p>
        <button type="button" onClick={clearCfError} aria-label={t('label_close')}>
          ×
        </button>
      </div>
    )
  }

  const title = isPayReject(lastError.name)
    ? t('label_pay_error')
    : t('label_action_error')
  const body =
    lastError.reason?.trim() ||
    t('label_something_went_wrong') ||
    t('label_unknown_error')

  return (
    <div
      ref={rootRef}
      className="error-dialog"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="error-dialog-title"
      aria-describedby="error-dialog-body"
      tabIndex={-1}
    >
      <div className="error-dialog__card">
        <h2 id="error-dialog-title" className="error-dialog__title">
          {title}
        </h2>
        <p id="error-dialog-body" className="error-dialog__body">
          {body}
        </p>
        <div className="error-dialog__actions">
          <button
            type="button"
            className="error-dialog__btn error-dialog__btn--primary"
            onClick={onReload}
          >
            {t('label_reload')}
          </button>
          {showHomeButton(getDoofFireball().session) ? (
            <button
              type="button"
              className="error-dialog__btn error-dialog__btn--secondary"
              onClick={onHome}
            >
              {t('label_home')}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  )
}
