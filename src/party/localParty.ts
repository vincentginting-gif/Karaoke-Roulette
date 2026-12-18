import { useCallback, useRef, useState } from 'react'
import type { PartyPlayer, PartyState, Rarity, TurnOrder } from './types'

// ─────────────────────────────────────────────────────────────
//  Lokale Party (ein Gerät, KEIN Server / kein Upstash nötig).
//  Gleiche Spielmechanik wie online – Namen, Reihenfolge, „schon
//  gesungen", Gewinner + Gold – nur komplett im Browser. Der Stand wird
//  gespeichert, damit ein Reload / gesperrtes Handy die Party nicht beendet.
// ─────────────────────────────────────────────────────────────

const KEY = 'kr.party.local'

interface Model {
  state: PartyState
  drawn: number[]
  streak: number
}

function genId(): string {
  try {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  } catch {
    /* Fallback */
  }
  return `p-${Math.random().toString(36).slice(2, 10)}`
}

function rollRarity(): Rarity {
  const r = Math.random()
  if (r < 1 / 10000) return 'gold'
  if (r < 0.05) return 'covert'
  if (r < 0.2) return 'classified'
  if (r < 0.5) return 'restricted'
  return 'milspec'
}

function pickWinnerIndex(count: number, drawn: number[], lastIndex: number | null, noRepeat: boolean) {
  if (count <= 1) return { index: 0, didReset: false }
  let candidates = Array.from({ length: count }, (_, i) => i)
  let didReset = false
  if (noRepeat) {
    const set = new Set(drawn)
    let cand = candidates.filter((i) => !set.has(i))
    if (cand.length === 0) {
      cand = candidates
      didReset = true
    }
    candidates = cand
  }
  if (lastIndex != null) {
    const wo = candidates.filter((i) => i !== lastIndex)
    if (wo.length > 0) candidates = wo
  }
  return { index: candidates[Math.floor(Math.random() * candidates.length)], didReset }
}

/** Zufällig, aber max. 2× dieselbe Person hintereinander. */
function nextIndex(order: TurnOrder, turnIndex: number, n: number, streak: number) {
  if (n <= 1) return { index: 0, streak: Math.min(streak + 1, 2) }
  if (order === 'random') {
    let candidates = Array.from({ length: n }, (_, i) => i)
    if (streak >= 2) candidates = candidates.filter((i) => i !== turnIndex)
    const index = candidates[Math.floor(Math.random() * candidates.length)]
    return { index, streak: index === turnIndex ? streak + 1 : 1 }
  }
  return { index: (turnIndex + 1) % n, streak: 1 }
}

function load(): Model | null {
  try {
    const m = JSON.parse(localStorage.getItem(KEY) || 'null')
    if (m && m.state && Array.isArray(m.state.players) && Array.isArray(m.state.meta?.songs)) return m
  } catch {
    /* defekt/blockiert */
  }
  return null
}
function persist(m: Model | null): void {
  try {
    if (m) localStorage.setItem(KEY, JSON.stringify(m))
    else localStorage.removeItem(KEY)
  } catch {
    /* Speicher voll – Party läuft trotzdem weiter */
  }
}

/** Gleiche Schnittstelle wie `useParty`, aber ohne Netzwerk. */
export function useLocalParty() {
  const modelRef = useRef<Model | null>(null)
  const [restored] = useState(() => {
    modelRef.current = load()
    return modelRef.current != null
  })
  const [state, setState] = useState<PartyState | null>(() => modelRef.current?.state ?? null)

  /** Neues Modell übernehmen (rev +1), speichern, rendern. */
  const commit = useCallback((m: Model | null) => {
    if (m) m.state = { ...m.state, rev: m.state.rev + 1 }
    modelRef.current = m
    persist(m)
    setState(m ? m.state : null)
  }, [])

  const update = useCallback(
    (fn: (m: Model) => Model | null) => {
      const cur = modelRef.current
      if (!cur) return
      const next = fn(cur)
      if (next) commit(next)
    },
    [commit],
  )

  const create = useCallback(
    (name: string, songs: string[]) => {
      commit({
        state: {
          code: 'LOKAL',
          rev: 0,
          meta: { name: name || 'Party', songs, songCount: songs.length, order: 'manual', noRepeat: true },
          players: [],
          turnIndex: 0,
          turnSeq: 0,
          seq: 0,
          event: null,
          drawnCount: 0,
        },
        drawn: [],
        streak: 1,
      })
    },
    [commit],
  )

  const addName = useCallback(
    async (raw: string) => {
      const name = raw.replace(/\s+/g, ' ').trim().slice(0, 40)
      if (!name) return
      update((m) => {
        if (m.state.players.length >= 50) return null
        const p: PartyPlayer = { id: genId(), name, mine: true }
        return { ...m, state: { ...m.state, players: [...m.state.players, p] } }
      })
    },
    [update],
  )

  const removeName = useCallback(
    async (id: string) => {
      update((m) => {
        const idx = m.state.players.findIndex((p) => p.id === id)
        if (idx < 0) return null
        const players = m.state.players.filter((_, i) => i !== idx)
        const n = players.length
        let ti = m.state.turnIndex
        if (idx < ti) ti -= 1
        ti = n ? ((ti % n) + n) % n : 0
        const wasCurrent = idx === m.state.turnIndex
        return {
          ...m,
          streak: wasCurrent ? 1 : m.streak,
          state: { ...m.state, players, turnIndex: ti, turnSeq: m.state.turnSeq + (wasCurrent ? 1 : 0) },
        }
      })
    },
    [update],
  )

  const setOrder = useCallback(
    async (order: TurnOrder) => update((m) => ({ ...m, state: { ...m.state, meta: { ...m.state.meta, order } } })),
    [update],
  )

  const setNoRepeat = useCallback(
    async (noRepeat: boolean) =>
      update((m) => ({
        ...m,
        drawn: noRepeat ? m.drawn : [],
        state: { ...m.state, drawnCount: noRepeat ? m.drawn.length : 0, meta: { ...m.state.meta, noRepeat } },
      })),
    [update],
  )

  const addSong = useCallback(
    async (raw: string) => {
      const song = raw.replace(/\s+/g, ' ').trim().slice(0, 200)
      if (!song) return
      update((m) => {
        const songs = [...m.state.meta.songs, song]
        return { ...m, state: { ...m.state, meta: { ...m.state.meta, songs, songCount: songs.length } } }
      })
    },
    [update],
  )

  const spin = useCallback(async () => {
    update((m) => {
      const s = m.state
      if (s.players.length === 0 || s.meta.songs.length === 0) return null
      const noRepeat = s.meta.noRepeat
      const { index, didReset } = pickWinnerIndex(s.meta.songs.length, m.drawn, s.event?.winnerIndex ?? null, noRepeat)
      const drawn = noRepeat ? (didReset ? [index] : [...m.drawn, index]) : []
      const current = s.players[s.turnIndex] ?? s.players[0]
      const seq = s.seq + 1
      return {
        ...m,
        drawn,
        state: {
          ...s,
          seq,
          drawnCount: drawn.length,
          event: {
            seq,
            winnerIndex: index,
            rarity: rollRarity(),
            singer: current.name,
            singerId: current.id,
            turnSeq: s.turnSeq,
            startAt: Date.now(),
          },
        },
      }
    })
  }, [update])

  const next = useCallback(async () => {
    update((m) => {
      const s = m.state
      if (s.players.length === 0) return null
      const { index, streak } = nextIndex(s.meta.order, s.turnIndex, s.players.length, m.streak)
      return { ...m, streak, state: { ...s, turnIndex: index, turnSeq: s.turnSeq + 1 } }
    })
  }, [update])

  const leave = useCallback(() => commit(null), [commit])

  return {
    state,
    session: null as { code: string; hostSecret?: string } | null,
    isHost: true,
    connectionLost: false,
    restored,
    create,
    leave,
    addName,
    removeName,
    addSong,
    setOrder,
    setNoRepeat,
    spin,
    next,
    skip: next,
  }
}
