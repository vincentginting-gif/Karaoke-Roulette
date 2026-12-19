// Solo/Offline: Start-Listen, Spin, Ergebnis (Karaoke-Link), Zurück-Navigation.
import { BASE, launch, newDevice, check, finish, openOffline } from './lib.mjs'

const b = await launch()
const p = await newDevice(b)
await openOffline(p)
check((await p.locator('.k-seg-btn').count()) === 2, 'Umschalter „Allein / Party" sichtbar')
check((await p.locator('.k-playlist').count()) >= 6, 'fertige Playlists als Liste')
await p.getByRole('button', { name: 'Party', exact: true }).click()
check((await p.locator('.k-party-option').count()) >= 1, 'Party-Tab zeigt die Party-Arten')
await p.getByRole('button', { name: 'Allein', exact: true }).click()

await p.locator('.k-playlist').first().click()
const skip = p.getByRole('button', { name: /Trotzdem spinnen/i })
await skip.click({ timeout: 2000 }).catch(() => {})
await p.waitForSelector('.btn-spin', { timeout: 8000 })
await p.locator('.btn-spin').click()
await p.waitForSelector('.result', { timeout: 20000 })
const title = (await p.locator('.result-title').textContent())?.trim()
const href = await p.locator('.btn-karaoke').getAttribute('href')
check(!!href && href.startsWith('https://www.youtube.com/results?search_query='), 'Karaoke-Video-Link vorhanden')
check(!!title && decodeURIComponent(href.replace(/\+/g, ' ')).includes(title), 'Karaoke-Suche enthält den Songtitel')
check(/karaoke$/i.test(decodeURIComponent(href)), 'Karaoke-Suche endet mit „karaoke"')
check((await p.locator('.header-back').count()) === 1, 'Ergebnis hat oben „Zurück"')
await p.locator('.header-back').click()
await p.waitForSelector('.btn-spin', { timeout: 4000 })
check(true, 'Zurück führt zum Spin-Screen')
// Einstellungen: per Tastatur bedienbar (Esc schließt, Fokus kehrt zurück)
await p.getByRole('button', { name: 'Einstellungen' }).first().click()
await p.waitForSelector('[role="dialog"][aria-modal="true"]')
check(await p.evaluate(() => document.querySelector('[role="dialog"]')?.contains(document.activeElement)), 'Fokus springt in den Einstellungen-Dialog')
await p.keyboard.press('Escape')
check((await p.locator('[role="dialog"]').count()) === 0, 'Esc schließt den Dialog')

// Offline-Start: Service Worker liefert die App auch ohne Netz
await p.goto(BASE + '/', { waitUntil: 'networkidle' })
await p.evaluate(() => navigator.serviceWorker?.ready)
await p.reload({ waitUntil: 'networkidle' }) // jetzt kontrolliert der SW die Seite
check(await p.evaluate(() => Boolean(navigator.serviceWorker?.controller)), 'Service Worker aktiv')
await p.context().setOffline(true)
await p.reload({ waitUntil: 'domcontentloaded' })
await p.waitForSelector('.welcome, .k-seg, .btn-spin', { timeout: 8000 })
check(true, 'App startet offline (aus dem Cache)')
await p.context().setOffline(false)
check(p.errors.length === 0, `keine JS-Fehler (${p.errors.join(' | ')})`)

// Blockierter Speicher (z. B. strenge Privatsphäre): kein weißer Bildschirm
const q = await newDevice(b)
await q.addInitScript(() => {
  const boom = () => {
    throw new Error('blocked')
  }
  Storage.prototype.getItem = boom
  Storage.prototype.setItem = boom
  Storage.prototype.removeItem = boom
})
await q.goto(BASE + '/', { waitUntil: 'networkidle' })
await q.getByRole('button', { name: /Sofort loslegen|Start now|바로 시작/i }).click()
await q.waitForSelector('.k-seg', { timeout: 5000 })
check(true, 'App läuft auch mit blockiertem Speicher')
check(q.errors.length === 0, `keine JS-Fehler bei blockiertem Speicher (${q.errors.join(' | ')})`)
await b.close()
finish('solo')
