// Gemeinsame Helfer für die E2E-Tests (Playwright).
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
let chromium
try {
  ;({ chromium } = require('playwright'))
} catch {
  console.error('Playwright fehlt: npm i -D playwright && npx playwright install chromium')
  process.exit(2)
}

export const BASE = process.env.E2E_BASE || 'http://localhost:4330'

export async function launch() {
  return chromium.launch()
}

/** Neues „Gerät" (eigener Browser-Kontext = eigener localStorage). */
export async function newDevice(browser, { width = 390, height = 844 } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height } })
  await ctx.route('**/api/cover**', (r) =>
    r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"cover":null}' }),
  )
  await ctx.route('**mzstatic.com/**', (r) => r.abort())
  const page = await ctx.newPage()
  page.errors = []
  page.on('pageerror', (e) => page.errors.push(e.message))
  await page.addInitScript(() => {
    try {
      localStorage.setItem('kr.lang', 'de')
    } catch {
      /* ignore */
    }
  })
  return page
}

let failed = 0
export function check(cond, msg) {
  if (cond) console.log('  ✓', msg)
  else {
    failed++
    console.log('  ✗ FAIL:', msg)
  }
}
export function finish(name) {
  console.log(failed ? `\n${name}: ${failed} FAILED` : `\n${name}: OK`)
  process.exit(failed ? 1 : 0)
}

/** Startseite -> Offline-Bereich. */
export async function openOffline(page) {
  await page.goto(BASE + '/', { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: /Sofort loslegen/i }).click()
  await page.waitForSelector('.offline-grid')
}

export async function addName(page, name) {
  await page.getByPlaceholder(/Name eintippen/).fill(name)
  await page.getByRole('button', { name: /Name hinzufügen/i }).click()
}
