// Typen für den Party-Modus (Frontend-Sicht auf den Server-Zustand).

export type TurnOrder = 'manual' | 'random'
export type Rarity = 'milspec' | 'restricted' | 'classified' | 'covert' | 'gold'

export interface PartyPlayer {
  id: string
  name: string
  /** Gehört dieser Name zu diesem Gerät? (lokal: immer true) */
  mine: boolean
}

export interface PartyEvent {
  seq: number
  winnerIndex: number
  rarity: Rarity
  singer: string
  singerId: string
  /** turnSeq zum Zeitpunkt des Spins. */
  turnSeq: number
  /** Server-Zeit (ms), zu der alle Geräte den Spin starten sollen. */
  startAt: number
}

export interface PartyState {
  code: string
  /** Revision – steigt bei jeder Änderung (ältere Antworten werden verworfen). */
  rev: number
  meta: { name: string; songs: string[]; songCount: number; order: TurnOrder; noRepeat: boolean }
  players: PartyPlayer[]
  turnIndex: number
  /** Steigt bei jedem Weitergeben – auch wenn dieselbe Person wieder dran ist. */
  turnSeq: number
  seq: number
  event: PartyEvent | null
  drawnCount: number
}

/** Antwort des Servers: Songliste kann fehlen, wenn sie unverändert ist. */
export type RawPartyState = Omit<PartyState, 'meta'> & {
  meta: Omit<PartyState['meta'], 'songs'> & { songs: string[] | null }
}

/** Lokale Sitzung (persistiert, damit ein Reload nicht aus der Party wirft). */
export interface PartySession {
  code: string
  hostSecret?: string
}
