// Unit-Tests der Party-Kernlogik gegen den In-Memory-Store.
//   npm run test:party
import { createMemStore } from './mem-store.mjs'
import {
  createRoom,
  getState,
  addPlayer,
  removePlayer,
  updateSettings,
  addSong,
  spin,
  nextTurn,
  pickWinnerIndex,
  nextTurnIndex,
  turnAfterRemoval,
  normalizeCode,
  rateLimit,
  MAX_PLAYERS,
  MAX_SONG_LEN,
} from '../api/party/_core.js'

let pass = 0
let fail = 0
function ok(cond, msg) {
  if (cond) pass++
  else {
    fail++
    console.error('  ✗ FAIL:', msg)
  }
}
async function rejects(promise, code, msg) {
  try {
    await promise
    ok(false, `${msg} (keine Exception)`)
  } catch (e) {
    ok(e.code === code, `${msg} (erwartet ${code}, war ${e.code})`)
  }
}
function lcg(seed) {
  let s = seed >>> 0
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}
const songs = ['A - x', 'B - x', 'C - x', 'D - x', 'E - x']

async function run() {
  // ── Reine Helfer ──
  {
    const rng = lcg(1)
    ok(pickWinnerIndex(3, [0, 1], null, true, rng).index === 2, 'No-Repeat wählt den einzig freien Index')
    ok(pickWinnerIndex(2, [0, 1], null, true, rng).didReset === true, 'alle gezogen -> Reset')
    ok(nextTurnIndex('manual', 0, 3, Math.random).index === 1, 'manuell 0->1')
    ok(nextTurnIndex('manual', 2, 3, Math.random).index === 0, 'manuell 2->0')
    let ti = 0
    let streak = 1
    let maxStreak = 1
    const r2 = lcg(7)
    for (let i = 0; i < 400; i++) {
      const r = nextTurnIndex('random', ti, 3, r2, streak)
      maxStreak = Math.max(maxStreak, r.streak)
      ti = r.index
      streak = r.streak
    }
    ok(maxStreak === 2, `zufällig: höchstens 2× hintereinander (max=${maxStreak})`)
    // Entfernen: [A,B,C], B dran (1); A (0) entfernt -> B bleibt dran (jetzt 0)
    ok(turnAfterRemoval(1, 0, 2) === 0, 'Entfernen vor dem Aktuellen: niemand wird übersprungen')
    ok(turnAfterRemoval(1, 2, 2) === 1, 'Entfernen nach dem Aktuellen: Index bleibt')
    ok(turnAfterRemoval(2, 2, 2) === 0, 'Letzten (aktuellen) entfernt -> wrap')
    ok(normalizeCode(' ab2cde ') === 'AB2CDE', 'Code normalisiert')
    let bad = false
    try {
      normalizeCode('../x')
    } catch (e) {
      bad = e.code === 'room_not_found'
    }
    ok(bad, 'ungültiger Code -> room_not_found')
  }

  // ── Ablauf mit zwei Geräten ──
  const store = createMemStore()
  const rng = lcg(42)
  const { code, hostSecret, state: s0 } = await createRoom(store, {
    name: 'Test',
    songs,
    order: 'manual',
    noRepeat: true,
    deviceId: 'devHost',
    initialNames: ['Anna'],
  })
  ok(/^[A-HJ-NP-Z2-9]{6}$/.test(code), 'Raum-Code im sicheren Alphabet')
  ok(s0.players.length === 1 && s0.players[0].mine === true, 'Anna gehört dem Host (mine)')
  ok(!JSON.stringify(s0).includes('devHost') && !JSON.stringify(s0).includes(hostSecret), 'öffentliche Sicht ohne Geräte-ID/Secret')

  await addPlayer(store, { code, deviceId: 'devB', name: 'Bob' })
  let st = await addPlayer(store, { code, deviceId: 'devB', name: '  Cara   Lee ' })
  ok(st.players.length === 3, '3 Spieler')
  ok(st.players[2].name === 'Cara Lee', 'Name bereinigt')
  ok(st.players[1].mine === true && st.players[0].mine === false, 'mine aus Sicht von Gerät B')
  ok((await getState(store, code, 'devHost')).players[0].mine === true, 'mine aus Sicht des Hosts')

  // Songs nur wenn nötig mitschicken
  ok((await getState(store, code, 'devB', songs.length)).meta.songs === null, 'Songliste weggelassen, wenn bekannt')
  ok(Array.isArray((await getState(store, code, 'devB', 2)).meta.songs), 'Songliste mitgeschickt, wenn veraltet')

  await rejects(spin(store, { code, deviceId: 'devB' }, { rng }), 'not_your_turn', 'fremdes Gerät darf nicht spinnen')
  st = await spin(store, { code, deviceId: 'devHost', expectSeq: 0 }, { rng, now: 2000 })
  ok(st.event.singer === 'Anna' && st.event.startAt === 3500, 'Spin: Anna, startAt = now + Vorlauf')
  ok(st.drawnCount === 1 && st.seq === 1, 'Spin gezählt')
  await rejects(spin(store, { code, deviceId: 'devHost', expectSeq: 0 }, { rng }), 'stale', 'Doppel-Tipp (alte seq) abgewiesen')

  // Doppel-Tipp auf „Nächster": nur EIN Wechsel
  const t0 = st.turnSeq
  const [n1, n2] = await Promise.allSettled([
    nextTurn(store, { code, deviceId: 'devHost', expectTurnSeq: t0 }, { rng }),
    nextTurn(store, { code, deviceId: 'devHost', expectTurnSeq: t0 }, { rng }),
  ])
  ok([n1, n2].filter((r) => r.status === 'fulfilled').length === 1, 'Doppel-Tipp „Nächster" überspringt niemanden')
  st = await getState(store, code, 'devB')
  ok(st.turnIndex === 1 && st.turnSeq === t0 + 1, 'Bob ist dran (turnSeq +1)')

  // Gleichzeitige Spins: genau einer gewinnt
  const [a, b] = await Promise.allSettled([
    spin(store, { code, deviceId: 'devB', expectSeq: st.seq }, { rng }),
    spin(store, { code, deviceId: 'devB', expectSeq: st.seq }, { rng }),
  ])
  ok([a, b].filter((r) => r.status === 'fulfilled').length === 1, 'gleichzeitige Spins: genau einer zählt')

  // Gleichzeitige Songs: keiner geht verloren (Raum-Sperre)
  const before = (await getState(store, code)).meta.songCount
  await Promise.all(['X - 1', 'Y - 2', 'Z - 3'].map((song) => addSong(store, { code, song })))
  const after = await getState(store, code)
  ok(after.meta.songCount === before + 3, `gleichzeitige Songs: alle gespeichert (${before} -> ${after.meta.songCount})`)
  ok(['X - 1', 'Y - 2', 'Z - 3'].every((x) => after.meta.songs.includes(x)), 'alle drei Songs vorhanden')
  ok((await addSong(store, { code, song: 'x'.repeat(500) })).meta.songs.at(-1).length === MAX_SONG_LEN, 'Song-Länge begrenzt')

  // Gleichzeitige Namen
  await Promise.all(['P1', 'P2', 'P3', 'P4'].map((name) => addPlayer(store, { code, deviceId: 'devC', name })))
  ok((await getState(store, code)).players.length === 7, 'gleichzeitige Namen: alle gespeichert')

  // Rev steigt monoton
  const r1 = (await getState(store, code)).rev
  await addSong(store, { code, song: 'R - r' })
  ok((await getState(store, code)).rev === r1 + 1, 'rev +1 pro Änderung')

  // Streak bleibt über Spins erhalten (max. 2× in Folge auch mit Spins dazwischen)
  {
    const s2 = createMemStore()
    const r = lcg(99)
    const room = await createRoom(s2, { songs, deviceId: 'd', order: 'random', initialNames: ['A', 'B', 'C'] })
    let st2 = room.state
    let prev = st2.turnIndex
    let run = 1
    let maxRun = 1
    for (let i = 0; i < 120; i++) {
      st2 = await spin(s2, { code: room.code, deviceId: 'd' }, { rng: r })
      st2 = await nextTurn(s2, { code: room.code, deviceId: 'd' }, { rng: r })
      run = st2.turnIndex === prev ? run + 1 : 1
      prev = st2.turnIndex
      maxRun = Math.max(maxRun, run)
    }
    ok(maxRun <= 2, `zufällig + Spins: nie mehr als 2× in Folge (max=${maxRun})`)
  }

  // Entfernen vor dem Aktuellen überspringt niemanden
  {
    const s3 = createMemStore()
    const room = await createRoom(s3, { songs, deviceId: 'd', initialNames: ['A', 'B', 'C'] })
    await nextTurn(s3, { code: room.code, deviceId: 'd' }, { rng })
    const aId = room.state.players[0].id
    const st3 = await removePlayer(s3, { code: room.code, deviceId: 'd', playerId: aId })
    ok(st3.players[st3.turnIndex].name === 'B', 'A entfernt, B bleibt dran')
    const st4 = await removePlayer(s3, { code: room.code, deviceId: 'd', playerId: st3.players[st3.turnIndex].id })
    ok(st4.players[st4.turnIndex].name === 'C' && st4.turnSeq > st3.turnSeq, 'Aktuellen entfernt -> nächster dran, neuer Turn')
  }

  // Rechte
  const bobId = (await getState(store, code)).players[1].id
  await rejects(removePlayer(store, { code, deviceId: 'devHost', playerId: bobId }), 'not_owner', 'fremde Namen nicht entfernbar')
  ok((await removePlayer(store, { code, deviceId: 'devHost', hostSecret, playerId: bobId })).players.every((p) => p.id !== bobId), 'Host darf entfernen')
  await rejects(updateSettings(store, { code, hostSecret: 'nope', order: 'random' }), 'not_host', 'Einstellungen nur Host')
  st = await updateSettings(store, { code, hostSecret, order: 'random', noRepeat: false })
  ok(st.meta.order === 'random' && st.meta.noRepeat === false && st.drawnCount === 0, 'Einstellungen gesetzt, No-Repeat aus leert Liste')
  // Host darf überspringen (Gerät weg)
  const cur = await getState(store, code, 'devHost')
  const skipped = await nextTurn(store, { code, deviceId: 'devHost', hostSecret }, { rng })
  ok(skipped.turnSeq === cur.turnSeq + 1, 'Host kann Turn überspringen')

  // Eingabe-Limits
  const big = await createRoom(createMemStore(), {
    songs,
    deviceId: 'd',
    initialNames: Array.from({ length: 80 }, (_, i) => `N${i}`),
  })
  ok(big.state.players.length === MAX_PLAYERS, 'Anfangsnamen auf MAX_PLAYERS begrenzt')
  await rejects(getState(store, 'ZZZZZZ'), 'room_not_found', 'unbekannter Code')

  // Rate-Limit
  {
    const s4 = createMemStore()
    for (let i = 0; i < 3; i++) await rateLimit(s4, 't', 'ip', 3, 60)
    await rejects(rateLimit(s4, 't', 'ip', 3, 60), 'rate_limited', 'Rate-Limit greift')
  }

  console.log(`\n${pass} passed, ${fail} failed`)
  process.exit(fail ? 1 : 0)
}

run().catch((e) => {
  console.error(e)
  process.exit(1)
})
