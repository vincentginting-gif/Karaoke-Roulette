// In-Memory-Store mit derselben Schnittstelle wie der Upstash-Store.
// Für Unit-Tests UND den lokalen Full-Stack-Party-Server (E2E).
// Jede Operation „await"et (wie über das Netz), damit Nebenläufigkeit real
// verschachtelt wird – so testen wir die Raum-Sperre wirklich.
const tick = () => new Promise((r) => setImmediate(r))

export function createMemStore() {
  const data = new Map() // key -> { v: string, exp: number|null }
  const alive = (k) => {
    const e = data.get(k)
    if (!e) return null
    if (e.exp != null && e.exp <= Date.now()) {
      data.delete(k)
      return null
    }
    return e
  }
  return {
    async get(k) {
      await tick()
      const e = alive(k)
      return e ? e.v : null
    },
    async set(k, v, ttlSec) {
      await tick()
      data.set(k, { v: String(v), exp: ttlSec ? Date.now() + ttlSec * 1000 : null })
    },
    async del(k) {
      await tick()
      data.delete(k)
    },
    async setNX(k, v, pxMs) {
      await tick()
      if (alive(k)) return false
      data.set(k, { v: String(v), exp: Date.now() + pxMs })
      return true
    },
    async incr(k) {
      await tick()
      const e = alive(k)
      const n = (e ? Number(e.v) || 0 : 0) + 1
      data.set(k, { v: String(n), exp: e ? e.exp : null })
      return n
    },
    async expire(k, ttlSec) {
      await tick()
      const e = alive(k)
      if (e) e.exp = Date.now() + ttlSec * 1000
    },
  }
}
