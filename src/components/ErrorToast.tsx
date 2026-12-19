import { useI18n } from '../i18n/i18n'
import { CloseIcon } from './icons'

interface ErrorToastProps {
  message: string
  onDismiss: () => void
}

/** Nicht-blockierende Fehlermeldung am unteren Rand. */
export function ErrorToast({ message, onDismiss }: ErrorToastProps) {
  const { t } = useI18n()
  return (
    <div className="toast" role="alert">
      <span className="toast-text">{message}</span>
      <button className="toast-close" onClick={onDismiss} aria-label={t('common.dismiss')}>
        <CloseIcon className="toast-close-icon" />
      </button>
    </div>
  )
}
