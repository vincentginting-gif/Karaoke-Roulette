import { useCallback, useEffect, useRef, useState } from 'react'
import * as api from './partyClient'
import type { PartySession, PartyState, RawPartyState, TurnOrder } from './types'

const SESSION_KEY = 'kr.party.session'
const POLL_BASE_MS = 1500 // schnell, solange sich etwas tut
const POLL_IDLE_MS = 3000 // gemächlicher, wenn länger nichts passiert
const FAILS_UNTIL_LOST = 3

function loadSession(): PartySession | null {
  try {
    const s = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null')
    if (s && typeof s.code === 'string') return s
  } catch {
    /* Speicher blockiert/defekt */
  }
  return null
}
function saveSession(s: PartySession | null): void {
  try {
    if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s))
    else localStorage.removeItem(SESSION_KEY)
  } catch {
    /* nicht kritisch */
  }
}

interface UsePartyOptions {
  /** Raum existiert nicht mehr (abgelaufen/ungültig). */
  onGone?: () => void
}

/**
 * Online-Party: Sitzung (überlebt einen Reload), Polling des Server-Zustands
 * (pausiert im Hintergrund, verlangsamt sich im Leerlauf) und alle Aktionen.
 * Aktionen werfen `PartyError` – die App zeigt dazu eine Meldung.
 */
export function useParty({ onGone }: UsePartyOptions = {}) {
  const [session, setSession] = useState<PartySession | null>(() => loadSession())
  const [state, setState] = useState<PartyState | null>(null)
  const [connectionLost, setConnectionLost] = useState(false)
  // Wurde beim Start eine gespeicherte Sitzung gefunden? (App stellt dann wieder her)
  const [restored] = useState(() => loadSession() != null)

  const sessionRef = useRef(session)
  sessionRef.current = session
  const stateRef = useRef<PartyState | null>(null)
  const onGoneRef = useRef(onGone)
  onGoneRef.current = onGone
  const kickRef = useRef<() => void>(() => {})

  const songCount = () => stateRef.current?.meta.songs.length ?? 0

  /** Übernimmt eine Server-Antwort – ältere Revisionen werden verworfen. */
  const apply = useCallback((raw: RawPartyState) => {
    const cur = stateRef.current
    const same = cur && cur.code === raw.code
    if (same && raw.rev < cur.rev) return
    if (same && raw.rev === cur.rev && raw.meta.songs == null) return // nichts Neues
    const songs = raw.meta.songs ?? (same ? cur.meta.songs : [])
    const next: PartyState = { ...raw, meta: { ...raw.meta, songs } }
    stateRef.current = next
    setState(next)
  }, [])

  /** Neuer Raum: Zustand komplett ersetzen (keine Revisions-Prüfung). */
  const replaceState = useCallback((raw: RawPartyState): PartyState => {
    const st: PartyState = { ...raw, meta: { ...raw.meta, songs: raw.meta.songs ?? [] } }
    stateRef.current = st
    setState(st)
    return st
  }, [])

  const end = useCallback(() => {
    saveSession(null)
    setSession(null)
    stateRef.current = null
    setState(null)
    setConnectionLost(false)
  }, [])

  // ── Polling ──
  useEffect(() => {
    const code = session?.code
    if (!code) return
    let alive = true
    let timer = 0
    let delay = POLL_BASE_MS
    let fails = 0

    const schedule = (ms: number) => {
      window.clearTimeout(timer)
      if (alive && !document.hidden) timer = window.setTimeout(tick, ms)
    }
    async function tick() {
      if (!alive || document.hidden) return
      const prevRev = stateRef.current?.rev
      try {
        const raw = await api.fetchState(code!, songCount())
        if (!alive) return
        apply(raw)
        fails = 0
        setConnectionLost(false)
        delay = raw.rev !== prevRev ? POLL_BASE_MS : Math.min(POLL_IDLE_MS, delay * 1.15)
      } catch (err) {
        if (!alive) return
        if ((err as api.PartyError).code === 'room_not_found') {
          end()
          onGoneRef.current?.()
          return
        }
        fails += 1
        if (fails >= FAILS_UNTIL_LOST) setConnectionLost(true)
        delay = Math.min(POLL_IDLE_MS * 2, delay * 1.5)
      }
      schedule(delay)
    }
    const onVisibility = () => {
      if (document.hidden) {
        window.clearTimeout(timer)
      } else {
        delay = POLL_BASE_MS
        schedule(0) // sofort aktualisieren, wenn man zurück in die App kommt
      }
    }
    kickRef.current = () => {
      delay = POLL_BASE_MS
      schedule(POLL_BASE_MS)
    }
    document.addEventListener('visibilitychange', onVisibility)
    schedule(0)
    return () => {
      alive = false
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisibility)
      kickRef.current = () => {}
    }
  }, [session?.code, apply, end])

  /** Führt eine Aktion aus und übernimmt den neuen Zustand. */
  const act = useCallback(
    async (fn: (s: PartySession, have: number) => Promise<RawPartyState>) => {
      const s = sessionRef.current
      if (!s) throw new api.PartyError('no_session', 0)
      try {
        apply(await fn(s, songCount()))
      } catch (err) {
        if ((err as api.PartyError).code === 'room_not_found') {
          end()
          onGoneRef.current?.()
        }
        throw err
      } finally {
        kickRef.current()
      }
    },
    [apply, end],
  )

  const create = useCallback(
    async (input: { name: string; songs: string[]; order: TurnOrder; noRepeat: boolean; initialNames: string[] }) => {
      const { code, hostSecret, state: raw } = await api.createRoom(input)
      const st = replaceState(raw)
      const s = { code, hostSecret }
      saveSession(s)
      setSession(s)
      return st
    },
    [replaceState],
  )

  const join = useCallback(
    async (rawCode: string) => {
      const code = rawCode.trim().toUpperCase()
      const raw = await api.joinRoom(code)
      // Gleicher Raum wie gespeichert? Dann Gastgeber-Rechte behalten.
      const prev = loadSession()
      const s = prev && prev.code === code ? prev : { code }
      const st = replaceState(raw)
      saveSession(s)
      setSession(s)
      return st
    },
    [replaceState],
  )

  const addName = useCallback(
    (name: string) => act((s, have) => api.addName(s.code, name.trim(), have)),
    [act],
  )
  const removeName = useCallback(
    (playerId: string) => act((s, have) => api.removeName(s.code, playerId, s.hostSecret, have)),
    [act],
  )
  const addSong = useCallback((song: string) => act((s, have) => api.addSong(s.code, song.trim(), have)), [act])
  const setOrder = useCallback(
    (order: TurnOrder) => act((s, have) => api.updateSettings(s.code, s.hostSecret ?? '', { order }, have)),
    [act],
  )
  const setNoRepeat = useCallback(
    (noRepeat: boolean) => act((s, have) => api.updateSettings(s.code, s.hostSecret ?? '', { noRepeat }, have)),
    [act],
  )
  const spin = useCallback(
    () => act((s, have) => api.spinRoom(s.code, stateRef.current?.seq ?? 0, have)),
    [act],
  )
  const next = useCallback(
    () => act((s, have) => api.nextTurn(s.code, stateRef.current?.turnSeq ?? 0, undefined, have)),
    [act],
  )
  /** Gastgeber: Person überspringen (z. B. wenn ihr Gerät weg ist). */
  const skip = useCallback(
    () => act((s, have) => api.nextTurn(s.code, stateRef.current?.turnSeq ?? 0, s.hostSecret, have)),
    [act],
  )

  return {
    session,
    state,
    isHost: Boolean(session?.hostSecret),
    connectionLost,
    restored,
    create,
    join,
    leave: end,
    addName,
    removeName,
    addSong,
    setOrder,
    setNoRepeat,
    spin,
    next,
    skip,
  }
}
