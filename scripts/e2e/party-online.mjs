// Online-Party mit zwei Geräten gegen den lokalen Full-Stack-Server.
import { BASE, launch, newDevice, check, finish, openOffline, addName } from './lib.mjs'

const b = await launch()
const host = await newDevice(b)
await openOffline(host)
await host.getByRole('button', { name: 'Party', exact: true }).click()
await host.getByRole('button', { name: /Mehrere Geräte/ }).click()
await host.locator('.k-playlist').first().click()
await host.waitForSelector('.party-code', { timeout: 8000 })
const code = (await host.locator('.party-code').textContent())?.trim()
check(/^[A-HJ-NP-Z2-9]{6}$/.test(code ?? ''), `Raum-Code ${code}`)
await host.getByRole('button', { name: /QR-Code/ }).click()
check((await host.locator('img.party-qr').count()) === 1, 'QR-Code wird angezeigt')
await addName(host, 'Host')
await host.waitForSelector('.party-spin')

const guest = await newDevice(b)
await guest.goto(`${BASE}/#party=${code}`, { waitUntil: 'networkidle' })
await guest.waitForSelector('.party-code', { timeout: 8000 })
check((await guest.locator('.party-spin').count()) === 0, 'Gast ist nicht dran')
await addName(guest, 'Bob')
await host.waitForFunction(() => document.querySelectorAll('.party-player').length === 2, null, { timeout: 6000 })
check(true, 'Host sieht Bob')
check((await guest.locator('.party-player-remove').count()) === 1, 'Gast darf nur eigenen Namen entfernen')

// Song vom Gast -> beim Host sichtbar
const n0 = await host.locator('.party-song').count()
await guest.getByPlaceholder(/Titel . Interpret/).fill('Extra - Song')
await guest.getByRole('button', { name: /Song hinzufügen/i }).click()
await host.waitForFunction((n) => document.querySelectorAll('.party-song').length === n + 1, n0, { timeout: 6000 })
check(true, 'Song synchron')

// Doppel-Tipp auf Spin -> nur ein Spin
await host.locator('.party-spin').dblclick()
await host.waitForSelector('.result', { timeout: 20000 })
await guest.waitForSelector('.result', { timeout: 20000 })
const h = (await host.locator('.result-title').textContent())?.trim()
const g = (await guest.locator('.result-title').textContent())?.trim()
check(!!h && h === g, `beide zeigen dasselbe Lied (${h})`)
const seq = await host.evaluate(async (c) => {
  const r = await fetch(`/api/party/state?code=${c}&have=0`)
  return (await r.json()).state.seq
}, code)
check(seq === 1, `Doppel-Tipp zählt nur einmal (seq=${seq})`)

// Gast lädt neu -> bleibt in der Party
await guest.reload({ waitUntil: 'networkidle' })
await guest.waitForSelector('.party-code', { timeout: 8000 })
check(true, 'Gast nach Reload wieder in der Party')

// Host gibt weiter -> beide auf dem Übergangsscreen, Bob dran
await host.getByRole('button', { name: /Nächster dran/i }).click()
await host.waitForSelector('.party-turn-slot.is-revealed', { timeout: 8000 })
check((await host.locator('.party-turn-name-text').textContent())?.includes('Bob'), 'Übergang zeigt Bob')
check((await host.getByRole('button', { name: /Bob überspringen/ }).count()) === 1, 'Host kann Bob überspringen')

// Gast ist auf der Lobby (nach Reload) -> sieht Spin
await guest.waitForSelector('.party-spin', { timeout: 8000 })
await guest.locator('.party-spin').click()
await guest.waitForSelector('.result', { timeout: 20000 })
await host.waitForSelector('.result', { timeout: 20000 })
check(
  (await host.locator('.result-title').textContent())?.trim() === (await guest.locator('.result-title').textContent())?.trim(),
  'Runde 2 synchron',
)

// Host überspringt Bob (z. B. Handy weg)
await host.locator('.header-back').click()
await host.waitForSelector('.party-code')
await host.getByRole('button', { name: /Bob überspringen/ }).click()
await host.waitForFunction(() => document.querySelector('.party-turn-name-text')?.textContent?.includes('Host'), null, {
  timeout: 8000,
})
check(true, 'Überspringen: Host wieder dran')
check(host.errors.length === 0 && guest.errors.length === 0, `keine JS-Fehler (${[...host.errors, ...guest.errors].join(' | ')})`)
await b.close()
finish('party-online')
