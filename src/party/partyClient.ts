// Dünner Client für die /api/party/* Endpunkte.
// Misst nebenbei den Zeitversatz zum Server, damit alle Geräte den
// Spin ~gleichzeitig starten (event.startAt ist Server-Zeit).
import { getDeviceId } from './deviceId'
import type { RawPartyState, TurnOrder } from './types'

// serverTime ≈ localTime + offset  →  localTarget = serverTarget - offset
let serverOffsetMs = 0

/** Rechnet eine Server-Zielzeit in lokale Uhrzeit (ms) um. */
export function toLocalTime(serverMs: number): number {
  return serverMs - serverOffsetMs
}

/** Fehler mit Code vom Server (z. B. not_your_turn, stale, room_not_found). */
export class PartyError extends Error {
  code: string
  status: number
  constructor(code: string, status: number) {
    super(code)
    this.code = code
    this.status = status
  }
}

interface ApiResult {
  ok: boolean
  error?: string
  state?: RawPartyState
  code?: string
  hostSecret?: string
  enabled?: boolean
}

async function call(path: string, body?: Record<string, unknown>, method = 'POST'): Promise<ApiResult> {
  let res: Response
  try {
    res = await fetch(`/api/party/${path}`, {
      method,
      headers: {
        'x-device-id': getDeviceId(),
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify({ deviceId: getDeviceId(), ...body }) : undefined,
    })
  } catch {
    throw new PartyError('network', 0)
  }
  const dateHeader = res.headers.get('date')
  if (dateHeader) {
    const serverMs = Date.parse(dateHeader)
    if (!Number.isNaN(serverMs)) serverOffsetMs = serverMs - Date.now()
  }
  let data: ApiResult
  try {
    data = (await res.json()) as ApiResult
  } catch {
    data = { ok: false, error: 'bad_response' }
  }
  if (!res.ok || !data.ok) throw new PartyError(data.error || `http_${res.status}`, res.status)
  return data
}

export async function partyHealth(): Promise<boolean> {
  try {
    const res = await fetch('/api/party/health')
    if (!res.ok) return false
    const data = (await res.json()) as ApiResult
    return Boolean(data.ok && data.enabled)
  } catch {
    return false
  }
}

export async function createRoom(input: {
  name: string
  songs: string[]
  order: TurnOrder
  noRepeat: boolean
  initialNames: string[]
}): Promise<{ code: string; hostSecret: string; state: RawPartyState }> {
  const data = await call('create', input)
  return { code: data.code as string, hostSecret: data.hostSecret as string, state: data.state as RawPartyState }
}

export async function joinRoom(code: string): Promise<RawPartyState> {
  return (await call('join', { code })).state as RawPartyState
}

export async function fetchState(code: string, haveSongs: number): Promise<RawPartyState> {
  const q = `state?code=${encodeURIComponent(code)}&have=${haveSongs}`
  return (await call(q, undefined, 'GET')).state as RawPartyState
}

export async function addName(code: string, name: string, haveSongs: number): Promise<RawPartyState> {
  return (await call('players', { code, action: 'add', name, haveSongs })).state as RawPartyState
}

export async function removeName(
  code: string,
  playerId: string,
  hostSecret: string | undefined,
  haveSongs: number,
): Promise<RawPartyState> {
  return (await call('players', { code, action: 'remove', playerId, hostSecret, haveSongs }))
    .state as RawPartyState
}

export async function updateSettings(
  code: string,
  hostSecret: string,
  patch: { order?: TurnOrder; noRepeat?: boolean },
  haveSongs: number,
): Promise<RawPartyState> {
  return (await call('settings', { code, hostSecret, haveSongs, ...patch })).state as RawPartyState
}

export async function addSong(code: string, song: string, haveSongs: number): Promise<RawPartyState> {
  return (await call('songs', { code, song, haveSongs })).state as RawPartyState
}

export async function spinRoom(code: string, expectSeq: number, haveSongs: number): Promise<RawPartyState> {
  return (await call('spin', { code, expectSeq, haveSongs })).state as RawPartyState
}

export async function nextTurn(
  code: string,
  expectTurnSeq: number,
  hostSecret: string | undefined,
  haveSongs: number,
): Promise<RawPartyState> {
  return (await call('next', { code, expectTurnSeq, hostSecret, haveSongs })).state as RawPartyState
}
