import { useEffect, useRef } from 'react'
import { useI18n } from '../i18n/i18n'
import { CloseIcon, ExternalIcon, MusicNoteIcon, SpotifyIcon, UndoIcon } from './icons'
import { LanguageSwitcher } from './LanguageSwitcher'

interface SettingsPanelProps {
  soundEnabled: boolean
  onToggleSound: () => void
  surpriseMode: boolean
  onToggleSurprise: () => void
  drawnCount: number
  onReset: () => void
  isGuest: boolean
  canExportGuest: boolean
  onExportGuest: () => void
  onExitGuest: () => void
  /** Läuft gerade eine Party? (dann „Party verlassen" statt Startseite) */
  inParty: boolean
  onClose: () => void
  onDisconnect: () => void
}

/** Kleiner, wiederverwendbarer Umschalter (Toggle-Switch). */
function Toggle({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean
  onChange: () => void
  label: string
  hint?: string
}) {
  return (
    <button className="setting-row" onClick={onChange} role="switch" aria-checked={checked}>
      <span className="setting-text">
        <span className="setting-label">{label}</span>
        {hint && <span className="setting-hint">{hint}</span>}
      </span>
      <span className={`switch${checked ? ' switch-on' : ''}`}>
        <span className="switch-knob" />
      </span>
    </button>
  )
}

/** Einstellungen als modale Overlay-Karte. */
export function SettingsPanel({
  soundEnabled,
  onToggleSound,
  surpriseMode,
  onToggleSurprise,
  drawnCount,
  onReset,
  isGuest,
  canExportGuest,
  onExportGuest,
  onExitGuest,
  inParty,
  onClose,
  onDisconnect,
}: SettingsPanelProps) {
  const { t } = useI18n()
  const dialogRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  // Barrierefreier Dialog: Fokus hinein, Esc schließt, Tab bleibt im Dialog,
  // beim Schließen zurück zum auslösenden Element.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    const dialog = dialogRef.current
    const focusables = () =>
      Array.from(
        dialog?.querySelectorAll<HTMLElement>('button:not([disabled]), [href], input, [tabindex]:not([tabindex="-1"])') ??
          [],
      )
    focusables()[0]?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onCloseRef.current()
        return
      }
      if (e.key !== 'Tab') return
      const items = focusables()
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      opener?.focus?.()
    }
  }, [])

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal"
        ref={dialogRef}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
      >
        <div className="modal-header">
          <h2 className="modal-title" id="settings-title">
            {t('settings.title')}
          </h2>
          <button className="modal-close" onClick={onClose} aria-label={t('settings.close')}>
            <CloseIcon className="toast-close-icon" />
          </button>
        </div>

        <div className="settings-list">
          <div className="setting-block">
            <span className="setting-label">{t('settings.language')}</span>
            <LanguageSwitcher className="lang-switch-settings" />
          </div>

          <Toggle
            checked={soundEnabled}
            onChange={onToggleSound}
            label={t('settings.sound')}
            hint={t('settings.soundHint')}
          />
          <Toggle
            checked={surpriseMode}
            onChange={onToggleSurprise}
            label={t('settings.surprise')}
            hint={t('settings.surpriseHint')}
          />

          {!inParty && (
          <button className="setting-action" onClick={onReset} disabled={drawnCount === 0}>
            <UndoIcon className="setting-action-icon" />
            <span className="setting-text">
              <span className="setting-label">{t('settings.reset')}</span>
              <span className="setting-hint">
                {drawnCount > 0
                  ? t('settings.resetHint', { n: drawnCount })
                  : t('settings.resetHintNone')}
              </span>
            </span>
          </button>
          )}

          {canExportGuest && (
            <button className="setting-action" onClick={onExportGuest}>
              <ExternalIcon className="setting-action-icon" />
              <span className="setting-text">
                <span className="setting-label">{t('settings.exportGuest')}</span>
                <span className="setting-hint">{t('settings.exportGuestHint')}</span>
              </span>
            </button>
          )}

          {isGuest || inParty ? (
            <button className="setting-action" onClick={onExitGuest}>
              <MusicNoteIcon className="setting-action-icon" />
              <span className="setting-text">
                <span className="setting-label">
                  {inParty ? t('party.leave') : t('settings.exitGuest')}
                </span>
                <span className="setting-hint">
                  {inParty ? t('settings.leavePartyHint') : t('settings.exitGuestHint')}
                </span>
              </span>
            </button>
          ) : (
            <button className="setting-action danger" onClick={onDisconnect}>
              <SpotifyIcon className="setting-action-icon" />
              <span className="setting-text">
                <span className="setting-label">{t('settings.disconnect')}</span>
                <span className="setting-hint">{t('settings.disconnectHint')}</span>
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
