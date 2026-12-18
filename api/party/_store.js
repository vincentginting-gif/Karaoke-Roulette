// ─────────────────────────────────────────────────────────────
//  Upstash-Redis-Store (REST) für den Party-Modus.
//  Reine I/O-Schicht. Die Zugangsdaten kommen aus den Env-Vars, die die
//  Vercel-Integration setzt – NICHTS davon im Frontend.
// ─────────────────────────────────────────────────────────────

// Je nach Vercel-/Upstash-Integration heißen die Zugangsdaten unterschiedlich –
// beide gängigen Varianten akzeptieren (Upstash-Marketplace bzw. Vercel-KV).
const URL = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN

/** Ist der Party-Server überhaupt eingerichtet? (sonst Feature aus) */
export function isConfigured() {
  return Boolean(URL && TOKEN)
}

async function cmd(args) {
  const r = await fetch(URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  })
  if (!r.ok) throw new Error(`redis http ${r.status}`)
  const data = await r.json()
  if (data && data.error) throw new Error(data.error)
  return data ? data.result : null
}

/** Store-Interface (async). Dieselbe Form nutzt der In-Memory-Store für Tests. */
export const upstashStore = {
  get: (k) => cmd(['GET', k]),
  set: (k, v, ttlSec) => (ttlSec ? cmd(['SET', k, v, 'EX', String(ttlSec)]) : cmd(['SET', k, v])),
  del: (k) => cmd(['DEL', k]),
  /** SET NX PX – true, wenn die Sperre erworben wurde. */
  setNX: async (k, v, pxMs) => (await cmd(['SET', k, v, 'NX', 'PX', String(pxMs)])) === 'OK',
  incr: (k) => cmd(['INCR', k]),
  expire: (k, ttlSec) => cmd(['EXPIRE', k, String(ttlSec)]),
}
