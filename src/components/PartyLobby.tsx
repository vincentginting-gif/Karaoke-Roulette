import { useEffect, useMemo, useRef, useState } from 'react'
import { renderSVG } from 'uqr'
import { useI18n } from '../i18n/i18n'
import type { PartyState, TurnOrder } from '../party/types'
import { playStop, playTick, unlockAudio } from '../roulette/audio'
import { Logo } from './Logo'
import { DiceIcon } from './icons'

/** Hinweis, wenn der Party-Server gerade nicht erreichbar ist. */
function ConnectionBanner({ show }: { show: boolean }) {
  const { t } = useI18n()
  if (!show) return null
  return (
    <p className="party-connection" role="status">
      <span aria-hidden="true">⚠️</span> {t('party.connectionLost')}
    </p>
  )
}

/** QR-Code zum Beitreten (lokal erzeugt, kein externer Dienst). */
function JoinQr({ link }: { link: string }) {
  const { t } = useI18n()
  const src = useMemo(() => {
    try {
      const svg = renderSVG(link, { border: 2, whiteColor: '#ffffff', blackColor: '#0b0b12' })
      return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
    } catch {
      return ''
    }
  }, [link])
  if (!src) return null
  return <img className="party-qr" src={src} alt={t('party.qrAlt')} width={148} height={148} />
}

interface PartyLobbyProps {
  state: PartyState
  isHost: boolean
  isMyTurn: boolean
  /** Gastgeber darf die aktuelle Person überspringen (Gerät weg o. Ä.). */
  canSkip: boolean
  /** Spin/Weitergeben läuft gerade. */
  busy: boolean
  connectionLost: boolean
  /** Lokale Party (ein Gerät, kein Code/Link zum Teilen). */
  local: boolean
  /** Einladungs-Link (online) – für QR-Code. */
  joinLink: string
  /** Ist der Song-Pool bereit? */
  ready: boolean
  onAddName: (name: string) => void
  onRemoveName: (playerId: string) => void
  onAddSong: (song: string) => void
  onSetOrder: (order: TurnOrder) => void
  onSetNoRepeat: (v: boolean) => void
  onSpin: () => void
  onSkip: () => void
  onCopyLink: () => void
  onLeave: () => void
}

/**
 * Party-Hub (Aufbau UND Spielbetrieb in einem Screen):
 * Code/QR teilen, Namen eintragen, Songs ergänzen, Einstellungen (nur
 * Gastgeber) und der große Spin-Button – aktiv nur, wenn dieses Gerät dran ist.
 */
export function PartyLobby({
  state,
  isHost,
  isMyTurn,
  canSkip,
  busy,
  connectionLost,
  local,
  joinLink,
  ready,
  onAddName,
  onRemoveName,
  onAddSong,
  onSetOrder,
  onSetNoRepeat,
  onSpin,
  onSkip,
  onCopyLink,
  onLeave,
}: PartyLobbyProps) {
  const { t } = useI18n()
  const [name, setName] = useState('')
  const [song, setSong] = useState('')
  const [showQr, setShowQr] = useState(false)
  const current = state.players[state.turnIndex]
  const singer = current?.name ?? '—'

  const add = () => {
    const n = name.trim()
    if (!n) return
    onAddName(n)
    setName('')
  }
  const addSong = () => {
    const s = song.trim()
    if (!s) return
    onAddSong(s)
    setSong('')
  }

  return (
    <section className="stage fade-in party">
      <header className="party-header">
        <div className="party-header-logo" aria-hidden="true">
          <Logo />
        </div>
        {local ? (
          <div className="party-code-box">
            <span className="party-code-label">{t('party.localTag')}</span>
            <span className="party-local-hint">{t('party.localHint')}</span>
          </div>
        ) : (
          <div className="party-code-box">
            <span className="party-code-label">{t('party.code')}</span>
            <span className="party-code" aria-label={state.code.split('').join(' ')}>
              {state.code}
            </span>
            <button className="offline-link-btn" onClick={onCopyLink}>
              <span aria-hidden="true">🔗</span> {t('party.copyLink')}
            </button>
            {joinLink && (
              <button
                className="offline-link-btn"
                onClick={() => setShowQr((v) => !v)}
                aria-expanded={showQr}
              >
                <span aria-hidden="true">▦</span> {t('party.qr')}
              </button>
            )}
          </div>
        )}
      </header>
      {!local && showQr && joinLink && (
        <div className="party-qr-wrap">
          <JoinQr link={joinLink} />
          <p className="party-hint">{t('party.qrHint')}</p>
        </div>
      )}

      <ConnectionBanner show={connectionLost} />

      {/* Wer ist dran + Spin */}
      <div className="party-turn">
        {state.players.length === 0 ? (
          <p className="party-turn-hint">{t('party.needNames')}</p>
        ) : (
          <>
            <p className="party-turn-label">{t('party.turn')}</p>
            <p className="party-turn-name" aria-live="polite">
              <span aria-hidden="true">🎤 </span>
              {singer}
            </p>
            {isMyTurn ? (
              <button
                className="btn btn-primary btn-spin glow-strong party-spin"
                onClick={onSpin}
                disabled={!ready || busy}
                aria-busy={busy}
              >
                <DiceIcon className="btn-icon" />
                {busy ? t('party.spinning') : t('party.spin')}
              </button>
            ) : (
              <p className="party-wait">{t('party.waitTurn', { name: singer })}</p>
            )}
            {canSkip && (
              <button className="btn btn-ghost party-skip" onClick={onSkip} disabled={busy}>
                <span aria-hidden="true">⏭</span> {t('party.skip', { name: singer })}
              </button>
            )}
          </>
        )}
      </div>

      {/* Namensliste */}
      <div className="party-players">
        <h3 className="offline-section">
          {t('party.players')} ({state.players.length})
        </h3>
        <ul className="party-player-list">
          {state.players.map((p, i) => {
            const active = i === state.turnIndex
            return (
              <li key={p.id} className={`party-player${active ? ' is-active' : ''}`}>
                <span className="party-player-name">
                  {active && <span aria-hidden="true">🎤 </span>}
                  {p.name}
                  {active && <span className="sr-only"> – {t('party.turn')}</span>}
                </span>
                {(p.mine || isHost) && (
                  <button
                    className="party-player-remove"
                    onClick={() => onRemoveName(p.id)}
                    aria-label={t('party.removeName', { name: p.name })}
                    title={t('party.removeName', { name: p.name })}
                  >
                    <span aria-hidden="true">✕</span>
                  </button>
                )}
              </li>
            )
          })}
        </ul>

        <form
          className="party-add"
          onSubmit={(e) => {
            e.preventDefault()
            add()
          }}
        >
          <input
            className="conv-name-input"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('party.namePlaceholder')}
            aria-label={t('party.addName')}
            maxLength={40}
            enterKeyHint="done"
          />
          <button className="btn btn-ghost" type="submit" disabled={!name.trim()}>
            <span aria-hidden="true">＋</span> {t('party.addName')}
          </button>
        </form>
        <p className="party-hint">{t('party.addHint')}</p>
      </div>

      {/* Songs der Playlist (komplett, scrollbar) + hinzufügen */}
      <div className="party-players">
        <h3 className="offline-section">
          <span aria-hidden="true">🎵 </span>
          {t('party.songs')} ({state.meta.songs.length})
        </h3>
        <ol className="party-song-list" tabIndex={0} aria-label={t('party.songs')}>
          {state.meta.songs.map((s, i) => (
            <li key={`${i}-${s}`} className="party-song">
              <span className="party-song-num" aria-hidden="true">
                {i + 1}
              </span>
              <span className="party-song-title">{s}</span>
            </li>
          ))}
        </ol>
        <form
          className="party-add"
          onSubmit={(e) => {
            e.preventDefault()
            addSong()
          }}
        >
          <input
            className="conv-name-input"
            type="text"
            value={song}
            onChange={(e) => setSong(e.target.value)}
            placeholder={t('party.songPlaceholder')}
            aria-label={t('party.addSong')}
            maxLength={120}
            enterKeyHint="done"
          />
          <button className="btn btn-ghost" type="submit" disabled={!song.trim()}>
            <span aria-hidden="true">＋</span> {t('party.addSong')}
          </button>
        </form>
      </div>

      {/* Einstellungen (nur Gastgeber) */}
      {isHost && (
        <div className="party-settings">
          <div className="conv-row">
            <span className="conv-row-label" id="party-order-label">
              {t('party.order')}
            </span>
            <div className="conv-seg" role="group" aria-labelledby="party-order-label">
              <button
                className={`conv-seg-btn${state.meta.order === 'manual' ? ' is-active' : ''}`}
                onClick={() => onSetOrder('manual')}
                aria-pressed={state.meta.order === 'manual'}
              >
                {t('party.orderManual')}
              </button>
              <button
                className={`conv-seg-btn${state.meta.order === 'random' ? ' is-active' : ''}`}
                onClick={() => onSetOrder('random')}
                aria-pressed={state.meta.order === 'random'}
              >
                {t('party.orderRandom')}
              </button>
            </div>
          </div>
          <label className="party-toggle">
            <input
              type="checkbox"
              checked={state.meta.noRepeat}
              onChange={(e) => onSetNoRepeat(e.target.checked)}
            />
            {t('party.noRepeat')}
          </label>
        </div>
      )}

      <button className="btn btn-ghost party-leave" onClick={onLeave}>
        {t('party.leave')}
      </button>
    </section>
  )
}

interface PartyTurnProps {
  singer: string
  /** Alle Namen (für die Auslos-Animation). */
  names: string[]
  isMyTurn: boolean
  canSkip: boolean
  busy: boolean
  connectionLost: boolean
  ready: boolean
  soundEnabled: boolean
  onSpin: () => void
  onSkip: () => void
  onBackToLobby: () => void
}

/**
 * Übergangs-/Handoff-Screen nach „Nächster dran": lost mit Ticks (verlangsamend)
 * die Namen durch und landet mit Reveal-Sound auf der Person, die dran ist.
 */
export function PartyTurn({
  singer,
  names,
  isMyTurn,
  canSkip,
  busy,
  connectionLost,
  ready,
  soundEnabled,
  onSpin,
  onSkip,
  onBackToLobby,
}: PartyTurnProps) {
  const { t } = useI18n()
  const [display, setDisplay] = useState(singer)
  const [revealed, setRevealed] = useState(false)
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    if (soundEnabled) unlockAudio()
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce || names.length < 2) {
      setDisplay(singer)
      setRevealed(true)
      if (soundEnabled) playStop()
      return
    }
    setRevealed(false)
    // Verlangsamende Ziehung (Slot-Machine-Gefühl) + Tick pro Schritt.
    let delay = 55
    let elapsed = 0
    let last = -1
    const tickOnce = () => {
      let idx = Math.floor(Math.random() * names.length)
      if (names.length > 1 && idx === last) idx = (idx + 1) % names.length
      last = idx
      setDisplay(names[idx])
      if (soundEnabled) playTick()
      elapsed += delay
      delay = Math.min(260, delay * 1.16)
      if (elapsed < 1250) {
        timerRef.current = window.setTimeout(tickOnce, delay)
      } else {
        setDisplay(singer)
        setRevealed(true)
        if (soundEnabled) playStop()
      }
    }
    timerRef.current = window.setTimeout(tickOnce, delay)
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [singer, names.join('|')])

  return (
    <section className="stage stage-center fade-in party-turn-screen">
      <ConnectionBanner show={connectionLost} />
      <div className={`party-turn-card${revealed ? ' is-revealed' : ''}`}>
        <p className="party-turn-kicker">
          <span aria-hidden="true">🎶 </span>
          {t('party.nextTurn')}
        </p>
        <div className={`party-turn-slot${revealed ? ' is-revealed' : ' is-shuffling'}`} aria-hidden={!revealed}>
          <span className="party-turn-mic" aria-hidden="true">
            🎤
          </span>
          <span className="party-turn-name-text">{display}</span>
        </div>
        {/* Für Screenreader nur das Endergebnis ansagen, nicht jedes Zwischen-Namen. */}
        <p className="sr-only" aria-live="polite">
          {revealed ? t('party.singerUp', { name: singer }) : ''}
        </p>
        {isMyTurn ? (
          <button
            className="btn btn-primary btn-spin glow-strong party-spin"
            onClick={onSpin}
            disabled={!ready || !revealed || busy}
            aria-busy={busy}
          >
            <DiceIcon className="btn-icon" />
            {busy ? t('party.spinning') : t('party.spin')}
          </button>
        ) : (
          <p className="party-wait">{revealed ? t('party.waitTurn', { name: singer }) : '…'}</p>
        )}
        {canSkip && revealed && (
          <button className="btn btn-ghost party-skip" onClick={onSkip} disabled={busy}>
            <span aria-hidden="true">⏭</span> {t('party.skip', { name: singer })}
          </button>
        )}
      </div>
      <button className="btn btn-ghost party-turn-back" onClick={onBackToLobby}>
        {t('party.back')}
      </button>
    </section>
  )
}

interface PartyJoinProps {
  onJoin: (code: string) => void
  error: string | null
  busy: boolean
}

/** Beitritts-Screen: Code eingeben. */
export function PartyJoin({ onJoin, error, busy }: PartyJoinProps) {
  const { t } = useI18n()
  const [code, setCode] = useState('')
  const valid = code.trim().length === 6
  return (
    <section className="stage stage-center fade-in party-join">
      <div className="party-header-logo" aria-hidden="true">
        <Logo />
      </div>
      <h2 className="picker-title">{t('party.joinTitle')}</h2>
      <p className="picker-subtitle" id="party-join-hint">
        {t('party.joinHint')}
      </p>
      <form
        className="party-join-form"
        onSubmit={(e) => {
          e.preventDefault()
          if (valid && !busy) onJoin(code.trim())
        }}
      >
        <input
          className="conv-name-input party-code-input"
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
          placeholder={t('party.codePlaceholder')}
          aria-label={t('party.code')}
          aria-describedby="party-join-hint"
          aria-invalid={Boolean(error)}
          maxLength={6}
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="go"
        />
        {error && (
          <p className="party-error" role="alert">
            {error}
          </p>
        )}
        <button className="btn btn-primary btn-spin glow-strong" type="submit" disabled={busy || !valid} aria-busy={busy}>
          {busy ? t('party.joining') : t('party.joinBtn')}
        </button>
      </form>
    </section>
  )
}
