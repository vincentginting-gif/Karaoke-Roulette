// ─────────────────────────────────────────────────────────────
//  Album-Cover ohne Login – über die iTunes Search API.
//
//  Keyless, CORS-fähig, kostenlos. Wird im Offline-Modus genutzt,
//  um zu eingetippten Songs echte Album-Cover zu laden (Platzhalter,
//  bis sie da sind). Ergebnisse werden gecacht (Speicher + localStorage).
// ─────────────────────────────────────────────────────────────

const CACHE_KEY = 'kr.covers.cache'
// „Nichts gefunden" wird als "!<Zeitstempel>" gemerkt und erst nach ein paar
// Tagen erneut versucht – spart bei jedem Start viele unnötige Anfragen.
const MISS_RETRY_MS = 3 * 24 * 60 * 60 * 1000

function loadCache(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) || '{}') as Record<string, string>
  } catch {
    return {}
  }
}

const mem: Record<string, string> = loadCache()
let persistTimer = 0

/** Gebündelt speichern (statt nach jedem einzelnen Cover den ganzen Cache). */
function persist(): void {
  if (persistTimer) return
  persistTimer = window.setTimeout(() => {
    persistTimer = 0
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(mem))
    } catch {
      /* Speicher voll o. ä. – Cache bleibt wenigstens im Speicher. */
    }
  }, 1500)
}

function isMiss(v: string | undefined): boolean {
  return Boolean(v && v.startsWith('!') && Date.now() - Number(v.slice(1)) < MISS_RETRY_MS)
}

/**
 * iTunes-Cover in einer bestimmten Größe (Kantenlänge in px). Für Listen und
 * Karten reichen 300 px; nur das große Ergebnis-Cover braucht 600 px.
 * Andere URLs (z. B. Spotify) bleiben unverändert.
 */
export function coverAt(url: string | null | undefined, size: number): string | null {
  if (!url) return null
  return url.replace(/\/\d{2,4}x\d{2,4}bb\./, `/${size}x${size}bb.`)
}

function keyOf(title: string, artist: string): string {
  return `${title}|${artist}`.toLowerCase().trim()
}

/** Bereits gecachtes Cover (synchron), falls vorhanden. */
export function cachedCover(title: string, artist: string): string | undefined {
  const v = mem[keyOf(title, artist)]
  return v && !v.startsWith('!') ? v : undefined
}

/**
 * Direkter iTunes-Aufruf (Fallback, wenn der eigene Proxy nicht da ist).
 * null = sicher nichts gefunden, undefined = vorübergehender Fehler.
 */
async function fetchCoverDirect(title: string, artist: string): Promise<string | null | undefined> {
  const term = encodeURIComponent(`${title} ${artist}`.trim())
  try {
    const res = await fetch(`https://itunes.apple.com/search?term=${term}&entity=song&limit=1`)
    if (!res.ok) throw new Error('itunes')
    const data = (await res.json()) as { results?: { artworkUrl100?: string }[] }
    const art = data.results?.[0]?.artworkUrl100
    if (!art) return null
    return art.replace('100x100bb', '600x600bb')
  } catch {
    return undefined
  }
}

/**
 * Lädt das Album-Cover zu „Titel + Interpret".
 * Zuerst über den eigenen Proxy (/api/cover, gleiche Origin – robust gegen
 * CORS/Adblocker/Regionssperren); fällt bei fehlendem Proxy (z. B. lokaler
 * Dev-Server ohne Vercel-Funktionen) auf den direkten iTunes-Aufruf zurück.
 * Ergebnis wird gecacht. Fehlertolerant (nie throw).
 */
export async function fetchCover(title: string, artist: string): Promise<string | null> {
  const k = keyOf(title, artist)
  const hit = mem[k]
  if (hit && !hit.startsWith('!')) return hit
  if (isMiss(hit)) return null

  // undefined = Fehler (nicht merken), null = sicher nichts gefunden (merken)
  let cover: string | null | undefined = undefined
  try {
    const res = await fetch(
      `/api/cover?title=${encodeURIComponent(title)}&artist=${encodeURIComponent(artist)}`,
    )
    if (res.ok) {
      // Proxy hat geantwortet -> Ergebnis übernehmen (auch null = nichts gefunden).
      const data = (await res.json()) as { cover?: string | null; transient?: boolean }
      cover = data.transient ? undefined : (data.cover ?? null)
    } else {
      // Proxy nicht verfügbar (404 o. ä.) -> direkt bei iTunes versuchen.
      cover = await fetchCoverDirect(title, artist)
    }
  } catch {
    // Netzwerkfehler beim Proxy -> direkter Versuch.
    cover = await fetchCoverDirect(title, artist)
  }

  if (cover) {
    mem[k] = cover
    persist()
  } else if (cover === null) {
    mem[k] = `!${Date.now()}`
    persist()
  }
  return cover ?? null
}

/**
 * Lädt Cover für viele Songs mit begrenzter Nebenläufigkeit (schont die API).
 * Ruft onCover(id, url) für jeden gefundenen Treffer auf.
 */
export async function prefetchCovers(
  items: { id: string; title: string; artist: string }[],
  onCover: (id: string, url: string) => void,
  concurrency = 5,
  onProgress?: (done: number, total: number) => void,
): Promise<void> {
  let next = 0
  let done = 0
  async function worker() {
    while (next < items.length) {
      const it = items[next++]
      const url = await fetchCover(it.title, it.artist)
      if (url) onCover(it.id, url)
      done++
      onProgress?.(done, items.length)
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => worker()))
}
