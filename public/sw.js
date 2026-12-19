// Karaoke Roulette – Service Worker (offline-fähig & installierbar).
//
// Strategie:
//  - Seitenaufrufe (Navigation): erst Netz (immer aktuelle Version), bei
//    Offline die zuletzt gespeicherte App-Shell.
//  - /assets/* (Dateinamen mit Hash, ändern sich nie): Cache zuerst.
//  - /api/* und fremde Domains: NIE cachen (Party/Live-Daten, Cover-Bilder
//    laufen über den normalen Browser-Cache).
const VERSION = 'kr-v2'
const SHELL = `${VERSION}-shell`
const ASSETS = `${VERSION}-assets`
const PRECACHE = ['/', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL)
      .then((c) => c.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return
  if (url.pathname.startsWith('/api/')) return

  // Navigation: Netz zuerst, offline -> gespeicherte Shell.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone()
            caches.open(SHELL).then((c) => c.put('/', copy))
          }
          return res
        })
        .catch(() => caches.match('/').then((r) => r || Response.error())),
    )
    return
  }

  // Gehashte Build-Dateien: Cache zuerst, sonst laden + merken.
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone()
              caches.open(ASSETS).then((c) => c.put(req, copy))
            }
            return res
          }),
      ),
    )
    return
  }

  // Sonstige eigene Dateien (Icons, Manifest): Cache mit Netz-Fallback.
  event.respondWith(caches.match(req).then((hit) => hit || fetch(req)))
})
