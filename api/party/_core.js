// ─────────────────────────────────────────────────────────────
//  Party-Kernlogik (I/O-frei bis auf den übergebenen `store`).
//
//  Ein Raum ist EIN Key:  kr:room:{code} = {
//    hostSecret, name, songs[], order, noRepeat, createdAt,
//    players: [{ id, name, owner }],         // owner = geheime Geräte-ID
//    turnIndex, streak, turnSeq,              // wer ist dran (+ Zähler)
//    seq, event, drawn[],                     // letzter Spin
//    rev                                      // Revision (jede Änderung +1)
//  }
//
//  Jede Änderung läuft unter einer Raum-Sperre (SET NX PX) → kein Read-
//  Modify-Write kann ein anderes überschreiben. Gelesen wird mit EINEM GET.
//  Der Gewinner wird SERVERSEITIG gezogen, damit alle Geräte garantiert
//  dasselbe Lied + dieselbe Rarity zeigen. rng/now sind injizierbar (Tests).
// ─────────────────────────────────────────────────────────────

import { randomInt } from 'node:crypto'

const TTL = 6 * 60 * 60 // 6 h – Räume räumen sich selbst auf
const START_DELAY_MS = 1500 // Vorlauf, damit alle ~synchron starten
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // ohne 0/O/1/I
const CODE_RE = /^[A-HJ-NP-Z2-9]{6}$/
export const MAX_SONGS = 1000
export const MAX_PLAYERS = 50
export const MAX_NAME = 40
export const MAX_SONG_LEN = 200
const LOCK_MS = 3000
const LOCK_TRIES = 60
const LOCK_WAIT_MS = 40

// ── Fehler mit HTTP-Status ──
export function httpError(status, code) {
  const e = new Error(code)
  e.status = status
  e.code = code
  return e
}

const kRoom = (c) => `kr:room:${c}`
const kLock = (c) => `kr:lock:${c}`

// ── Zufall ──
/** Kryptografisch sicherer Code/Secret (nicht erratbar). */
function secureStr(len) {
  let s = ''
  for (let i = 0; i < len; i++) s += ALPHABET[randomInt(ALPHABET.length)]
  return s
}

/** Raum-Code normalisieren + prüfen (ungültig -> wie „nicht gefunden"). */
export function normalizeCode(raw) {
  const code = String(raw || '').trim().toUpperCase()
  if (!CODE_RE.test(code)) throw httpError(404, 'room_not_found')
  return code
}

/** Rarity des Gewinners – identische Schwellen wie im Frontend (Gold = 1/10000). */
export function rollRarity(rng) {
  const r = rng()
  if (r < 1 / 10000) return 'gold'
  if (r < 0.05) return 'covert'
  if (r < 0.2) return 'classified'
  if (r < 0.5) return 'restricted'
  return 'milspec'
}

/** Zieht einen Song-Index; meidet bereits gezogene (No-Repeat) und den letzten. */
export function pickWinnerIndex(count, drawn, lastIndex, noRepeat, rng) {
  if (count <= 0) throw httpError(400, 'no_songs')
  if (count === 1) return { index: 0, didReset: false }
  let candidates = []
  for (let i = 0; i < count; i++) candidates.push(i)
  let didReset = false
  if (noRepeat) {
    const drawnSet = new Set(drawn)
    let cand = candidates.filter((i) => !drawnSet.has(i))
    if (cand.length === 0) {
      cand = candidates
      didReset = true
    }
    candidates = cand
  }
  if (lastIndex != null) {
    const withoutLast = candidates.filter((i) => i !== lastIndex)
    if (withoutLast.length > 0) candidates = withoutLast
  }
  return { index: candidates[Math.floor(rng() * candidates.length)], didReset }
}

/**
 * Nächster Turn-Index.
 *  - manuell: der Reihe nach.
 *  - zufällig: irgendwer – aber MAX. 2× dieselbe Person hintereinander.
 * `streak` = wie oft die aktuelle Person schon in Folge dran war.
 */
export function nextTurnIndex(order, turnIndex, n, rng, streak = 1) {
  if (n <= 1) return { index: 0, streak: Math.min(streak + 1, 2) }
  if (order === 'random') {
    let candidates = []
    for (let i = 0; i < n; i++) candidates.push(i)
    if (streak >= 2) candidates = candidates.filter((i) => i !== turnIndex)
    const index = candidates[Math.floor(rng() * candidates.length)]
    return { index, streak: index === turnIndex ? streak + 1 : 1 }
  }
  return { index: (turnIndex + 1) % n, streak: 1 }
}

/** Turn-Index nach dem Entfernen von Spieler `removedIdx` (niemand wird übersprungen). */
export function turnAfterRemoval(turnIndex, removedIdx, nAfter) {
  if (nAfter <= 0) return 0
  let ti = turnIndex
  if (removedIdx < ti) ti -= 1 // Liste rückt nach – derselbe Spieler bleibt dran
  return ((ti % nAfter) + nAfter) % nAfter
}

// ── Laden / Speichern / Sperre ──
async function loadRoom(store, code) {
  const raw = await store.get(kRoom(code))
  if (!raw) throw httpError(404, 'room_not_found')
  return JSON.parse(raw)
}
async function saveRoom(store, code, room) {
  await store.set(kRoom(code), JSON.stringify(room), TTL)
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/**
 * Führt `fn(room)` exklusiv für diesen Raum aus und speichert das Ergebnis
 * (rev + 1). Andere Änderungen warten kurz auf die Sperre.
 */
async function mutate(store, code, fn) {
  const token = secureStr(12)
  let got = false
  for (let i = 0; i < LOCK_TRIES; i++) {
    if (await store.setNX(kLock(code), token, LOCK_MS)) {
      got = true
      break
    }
    await sleep(LOCK_WAIT_MS + Math.floor(Math.random() * 30))
  }
  if (!got) throw httpError(503, 'busy')
  try {
    const room = await loadRoom(store, code)
    const result = await fn(room)
    room.rev = (room.rev || 0) + 1
    await saveRoom(store, code, room)
    return { room, result }
  } finally {
    // Nur die eigene Sperre lösen (falls sie zwischenzeitlich abgelaufen ist).
    if ((await store.get(kLock(code))) === token) await store.del(kLock(code))
  }
}

/**
 * Öffentliche Sicht eines Raums für ein Gerät: keine Geräte-IDs/Secrets,
 * stattdessen `mine` pro Spieler. Die Songliste wird weggelassen, wenn der
 * Client sie schon in dieser Länge hat (spart Daten beim Polling).
 */
export function publicView(code, room, viewer, haveSongs) {
  const songs = room.songs || []
  const includeSongs = haveSongs == null || Number(haveSongs) !== songs.length
  return {
    code,
    rev: room.rev || 0,
    meta: {
      name: room.name,
      order: room.order,
      noRepeat: room.noRepeat,
      songCount: songs.length,
      songs: includeSongs ? songs : null,
    },
    players: (room.players || []).map((p) => ({ id: p.id, name: p.name, mine: Boolean(viewer) && p.owner === viewer })),
    turnIndex: room.turnIndex || 0,
    turnSeq: room.turnSeq || 0,
    seq: room.seq || 0,
    event: room.event || null,
    drawnCount: (room.drawn || []).length,
  }
}

function cleanName(raw) {
  return String(raw || '').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME)
}
function cleanSong(raw) {
  return String(raw || '').replace(/\s+/g, ' ').trim().slice(0, MAX_SONG_LEN)
}
function requireDevice(raw) {
  const id = String(raw || '').trim().slice(0, 100)
  if (!id) throw httpError(400, 'no_device')
  return id
}
function isHost(room, secret) {
  return Boolean(secret) && secret === room.hostSecret
}

/** Einfaches Rate-Limit (pro Schlüssel, z. B. IP) – schützt vor Code-Raten/Spam. */
export async function rateLimit(store, bucket, key, max, windowSec) {
  if (!key) return
  const k = `kr:rl:${bucket}:${key}`
  const n = await store.incr(k)
  if (n === 1) await store.expire(k, windowSec)
  if (n > max) throw httpError(429, 'rate_limited')
}

// ── Öffentliche Aktionen ──

/** Neuen Raum anlegen; gibt Code + hostSecret + Sicht zurück. */
export async function createRoom(store, params, opts = {}) {
  const now = opts.now || Date.now()
  const songs = (Array.isArray(params.songs) ? params.songs : []).map(cleanSong).filter(Boolean)
  if (songs.length === 0) throw httpError(400, 'no_songs')
  if (songs.length > MAX_SONGS) throw httpError(400, 'too_many_songs')
  const deviceId = requireDevice(params.deviceId)

  let code = ''
  for (let attempt = 0; attempt < 8; attempt++) {
    const candidate = secureStr(6)
    if (!(await store.get(kRoom(candidate)))) {
      code = candidate
      break
    }
  }
  if (!code) throw httpError(500, 'code_collision')

  const initial = (Array.isArray(params.initialNames) ? params.initialNames : [])
    .map(cleanName)
    .filter(Boolean)
    .slice(0, MAX_PLAYERS)
  const room = {
    hostSecret: secureStr(24),
    name: cleanName(params.name) || 'Party',
    songs,
    order: params.order === 'random' ? 'random' : 'manual',
    noRepeat: params.noRepeat !== false,
    createdAt: now,
    players: initial.map((name) => ({ id: secureStr(10), name, owner: deviceId })),
    turnIndex: 0,
    streak: 1,
    turnSeq: 0,
    seq: 0,
    event: null,
    drawn: [],
    rev: 1,
  }
  await saveRoom(store, code, room)
  return { code, hostSecret: room.hostSecret, state: publicView(code, room, deviceId) }
}

/** Raum-Zustand lesen (ein GET). */
export async function getState(store, rawCode, viewer, haveSongs) {
  const code = normalizeCode(rawCode)
  const room = await loadRoom(store, code)
  return publicView(code, room, viewer, haveSongs)
}

/** Spieler (Name) hinzufügen – gehört dem eintragenden Gerät. */
export async function addPlayer(store, params) {
  const code = normalizeCode(params.code)
  const deviceId = requireDevice(params.deviceId)
  const name = cleanName(params.name)
  if (!name) throw httpError(400, 'no_name')
  const { room } = await mutate(store, code, (r) => {
    if ((r.players || []).length >= MAX_PLAYERS) throw httpError(400, 'too_many_players')
    r.players = [...(r.players || []), { id: secureStr(10), name, owner: deviceId }]
  })
  return publicView(code, room, deviceId, params.haveSongs)
}

/** Spieler entfernen – eigenes Gerät oder Gastgeber. Niemand wird übersprungen. */
export async function removePlayer(store, params) {
  const code = normalizeCode(params.code)
  const deviceId = requireDevice(params.deviceId)
  const { room } = await mutate(store, code, (r) => {
    const players = r.players || []
    const idx = players.findIndex((p) => p.id === params.playerId)
    if (idx < 0) return
    if (!isHost(r, params.hostSecret) && players[idx].owner !== deviceId) throw httpError(403, 'not_owner')
    const removedWasCurrent = idx === r.turnIndex
    r.players = players.filter((_, i) => i !== idx)
    r.turnIndex = turnAfterRemoval(r.turnIndex || 0, idx, r.players.length)
    if (removedWasCurrent) {
      // Die Person, die dran war, ist weg -> neuer Turn (alle Geräte wechseln).
      r.turnSeq = (r.turnSeq || 0) + 1
      r.streak = 1
    }
  })
  return publicView(code, room, deviceId, params.haveSongs)
}

/** Song zur Playlist hinzufügen (jede:r im Raum darf). */
export async function addSong(store, params) {
  const code = normalizeCode(params.code)
  const song = cleanSong(params.song)
  if (!song) throw httpError(400, 'no_song')
  const { room } = await mutate(store, code, (r) => {
    if ((r.songs || []).length >= MAX_SONGS) throw httpError(400, 'too_many_songs')
    r.songs = [...(r.songs || []), song]
  })
  return publicView(code, room, params.deviceId, params.haveSongs)
}

/** Einstellungen ändern (nur Gastgeber): Reihenfolge / No-Repeat. */
export async function updateSettings(store, params) {
  const code = normalizeCode(params.code)
  const { room } = await mutate(store, code, (r) => {
    if (!isHost(r, params.hostSecret)) throw httpError(403, 'not_host')
    if (params.order === 'manual' || params.order === 'random') r.order = params.order
    if (typeof params.noRepeat === 'boolean') {
      r.noRepeat = params.noRepeat
      if (!r.noRepeat) r.drawn = []
    }
  })
  return publicView(code, room, params.deviceId, params.haveSongs)
}

/**
 * Spin auslösen – nur das Gerät der Person, die dran ist.
 * `expectSeq` (optional): schützt vor Doppel-Tippen / gleichzeitigen Spins.
 */
export async function spin(store, params, opts = {}) {
  const rng = opts.rng || Math.random
  const now = opts.now || Date.now()
  const code = normalizeCode(params.code)
  const deviceId = requireDevice(params.deviceId)
  const { room } = await mutate(store, code, (r) => {
    const players = r.players || []
    if (players.length === 0) throw httpError(400, 'no_players')
    if (params.expectSeq != null && Number(params.expectSeq) !== (r.seq || 0)) throw httpError(409, 'stale')
    const current = players[r.turnIndex] || players[0]
    if (current.owner !== deviceId) throw httpError(403, 'not_your_turn')

    const noRepeat = r.noRepeat !== false
    const lastIndex = r.event ? r.event.winnerIndex : null
    const { index, didReset } = pickWinnerIndex(r.songs.length, r.drawn || [], lastIndex, noRepeat, rng)
    r.drawn = noRepeat ? (didReset ? [index] : [...(r.drawn || []), index]) : []
    r.seq = (r.seq || 0) + 1
    r.event = {
      seq: r.seq,
      winnerIndex: index,
      rarity: rollRarity(rng),
      singer: current.name,
      singerId: current.id,
      turnSeq: r.turnSeq || 0,
      startAt: now + START_DELAY_MS,
    }
  })
  return publicView(code, room, deviceId, params.haveSongs)
}

/**
 * Turn weitergeben – Gerät der aktuellen Person oder Gastgeber („Überspringen").
 * `expectTurnSeq` (optional): verhindert, dass Doppel-Tippen zwei Leute überspringt.
 */
export async function nextTurn(store, params, opts = {}) {
  const rng = opts.rng || Math.random
  const code = normalizeCode(params.code)
  const deviceId = requireDevice(params.deviceId)
  const { room } = await mutate(store, code, (r) => {
    const players = r.players || []
    if (players.length === 0) throw httpError(400, 'no_players')
    if (params.expectTurnSeq != null && Number(params.expectTurnSeq) !== (r.turnSeq || 0)) {
      throw httpError(409, 'stale')
    }
    const current = players[r.turnIndex] || players[0]
    if (!isHost(r, params.hostSecret) && current.owner !== deviceId) throw httpError(403, 'not_your_turn')
    const { index, streak } = nextTurnIndex(r.order, r.turnIndex || 0, players.length, rng, r.streak || 1)
    r.turnIndex = index
    r.streak = streak
    r.turnSeq = (r.turnSeq || 0) + 1
  })
  return publicView(code, room, deviceId, params.haveSongs)
}
