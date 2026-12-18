// Kleine Helfer für die Party-Endpunkte.
import { isConfigured, upstashStore } from './_store.js'

export function send(res, status, obj) {
  res.setHeader('Content-Type', 'application/json')
  res.setHeader('Cache-Control', 'no-store')
  res.status(status).json(obj)
}

/** Body robust lesen (Vercel parst JSON meist selbst; Fallback für Rohdaten). */
export function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body)
    } catch {
      return {}
    }
  }
  return {}
}

/** IP des Aufrufers (für das Rate-Limit). */
export function clientIp(req) {
  const fwd = req.headers['x-forwarded-for']
  const first = Array.isArray(fwd) ? fwd[0] : String(fwd || '').split(',')[0]
  return first.trim() || (req.socket && req.socket.remoteAddress) || ''
}

/**
 * Baut einen Endpunkt: prüft Methode + ob der Server eingerichtet ist,
 * ruft `fn({ body, query, req, store })` und schickt `{ ok: true, ...result }`.
 * Fehler mit `status`/`code` gehen 1:1 an den Client, alles andere als 500.
 */
// Test-Haken: der lokale Dev-/E2E-Server injiziert hier einen In-Memory-Store.
export function partyStore() {
  return globalThis.__KR_PARTY_STORE__ || upstashStore
}
export function partyEnabled() {
  return Boolean(globalThis.__KR_PARTY_STORE__) || isConfigured()
}

export function endpoint(method, fn) {
  return async function handler(req, res) {
    if (req.method !== method) return send(res, 405, { ok: false, error: 'method' })
    if (!partyEnabled()) return send(res, 503, { ok: false, error: 'party_disabled', enabled: false })
    try {
      const result = await fn({ body: readBody(req), query: req.query || {}, req, store: partyStore() })
      send(res, 200, { ok: true, ...result })
    } catch (err) {
      const status = err && err.status ? err.status : 500
      if (status >= 500) console.error('[party]', err)
      send(res, status, { ok: false, error: (err && err.code) || 'server_error' })
    }
  }
}
