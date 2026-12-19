// Lokale Party (ein Gerät, ohne Server-Zwang) inkl. Reload-Festigkeit.
import { launch, newDevice, check, finish, openOffline, addName } from './lib.mjs'

const b = await launch()
const p = await newDevice(b)
await openOffline(p)
await p.getByRole('button', { name: 'Party', exact: true }).click()
await p.getByRole('button', { name: /Party auf diesem Gerät/ }).click()
await p.locator('.k-playlist').first().click()
await p.waitForSelector('.party')
check((await p.locator('.party-local-hint').count()) === 1, 'lokale Lobby')
await addName(p, 'Anna')
await addName(p, 'Ben')
await addName(p, 'Cleo')
check((await p.locator('.party-player').count()) === 3, '3 Namen')

// Reload -> Party läuft weiter (Namen bleiben)
await p.reload({ waitUntil: 'networkidle' })
await p.waitForSelector('.party', { timeout: 6000 })
check((await p.locator('.party-player').count()) === 3, 'nach Reload: Party + Namen noch da')

// Song hinzufügen
const before = await p.locator('.party-song').count()
await p.getByPlaceholder(/Titel . Interpret/).fill('Mein Song - Ich')
await p.getByRole('button', { name: /Song hinzufügen/i }).click()
check((await p.locator('.party-song').count()) === before + 1, 'Song hinzugefügt (Liste komplett)')

// Spin -> Ergebnis
await p.locator('.party-spin').click()
await p.waitForSelector('.result', { timeout: 20000 })
check((await p.locator('.result-singer-banner').textContent())?.includes('Anna'), 'Anna singt')

// Ben entfernen geht, ohne dass jemand übersprungen wird: zurück zur Lobby
await p.getByRole('button', { name: /Nächster dran/i }).click()
await p.waitForSelector('.party-turn-slot.is-revealed', { timeout: 6000 })
check((await p.locator('.party-turn-name-text').textContent())?.includes('Ben'), 'Übergang landet auf Ben')
await p.locator('.party-turn-back').click()
await p.getByRole('button', { name: 'Anna entfernen' }).click()
check((await p.locator('.party-turn-name').textContent())?.includes('Ben'), 'Anna (vor Ben) entfernt -> Ben bleibt dran')

// Verlassen mit Rückfrage
p.once('dialog', (d) => d.dismiss())
await p.locator('.party-leave').click()
check((await p.locator('.party').count()) === 1, 'Abbrechen der Rückfrage: Party bleibt')
p.once('dialog', (d) => d.accept())
await p.locator('.party-leave').click()
await p.waitForSelector('.k-seg')
await p.reload({ waitUntil: 'networkidle' })
check((await p.locator('.party').count()) === 0, 'verlassen -> nach Reload keine Party mehr')
check(p.errors.length === 0, `keine JS-Fehler (${p.errors.join(' | ')})`)
await b.close()
finish('party-local')
