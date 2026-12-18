// Stabile, zufällige Geräte-ID (pro Browser). Damit „gehört" ein
// eingetragener Name genau dem Gerät, das ihn angelegt hat. Bleibt geheim
// (der Server zeigt anderen nur „mine: true/false").
const KEY = 'kr.party.deviceId'
let cached: string | null = null

function randomId(): string {
  try {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  } catch {
    /* Fallback unten */
  }
  return `dev-${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`
}

export function getDeviceId(): string {
  if (cached) return cached
  try {
    const existing = localStorage.getItem(KEY)
    if (existing) return (cached = existing)
    const id = randomId()
    localStorage.setItem(KEY, id)
    return (cached = id)
  } catch {
    // Speicher blockiert: wenigstens für diese Sitzung stabil bleiben.
    return (cached = randomId())
  }
}
