// Lokaler Full-Stack-Testserver: liefert dist/ aus und führt die ECHTEN
// Endpunkte aus api/party/*.js aus – mit In-Memory-Store statt Upstash.
// Für E2E-Tests und lokales Ausprobieren. NICHT für Produktion.
//   node scripts/party-dev-server.mjs [port]
import http from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createMemStore } from './mem-store.mjs'

globalThis.__KR_PARTY_STORE__ = createMemStore()

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const DIST = join(ROOT, 'dist')
const PORT = Number(process.argv[2]) || 4330
const ENDPOINTS = new Set(['health', 'create', 'join', 'state', 'players', 'songs', 'settings', 'spin', 'next'])

const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.ico': 'image/x-icon',
}

function readJson(req) {
  return new Promise((resolve) => {
    let data = ''
    req.on('data', (c) => (data += c))
    req.on('end', () => {
      try {
        resolve(data ? JSON.parse(data) : {})
      } catch {
        resolve({})
      }
    })
  })
}

/** Minimaler Vercel-kompatibler req/res-Shim. */
async function runEndpoint(name, req, res, url) {
  const mod = await import(pathToFileURL(join(ROOT, 'api', 'party', `${name}.js`)).href)
  const vreq = {
    method: req.method,
    headers: req.headers,
    query: Object.fromEntries(url.searchParams),
    body: req.method === 'POST' ? await readJson(req) : undefined,
    socket: req.socket,
  }
  const vres = {
    _status: 200,
    setHeader: (k, v) => res.setHeader(k, v),
    status(code) {
      this._status = code
      return this
    },
    json(obj) {
      res.writeHead(this._status, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify(obj))
    },
  }
  await mod.default(vreq, vres)
}

async function serveStatic(res, pathname) {
  const rel = pathname === '/' ? '/index.html' : pathname
  const file = join(DIST, normalize(rel).replace(/^(\.\.[/\\])+/, ''))
  try {
    const body = await readFile(file)
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' })
    res.end(body)
  } catch {
    const html = await readFile(join(DIST, 'index.html')).catch(() => null)
    res.writeHead(html ? 200 : 404, { 'Content-Type': 'text/html' })
    res.end(html || 'not found')
  }
}

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, `http://localhost:${PORT}`)
    const p = url.pathname
    const m = /^\/api\/party\/([a-z]+)$/.exec(p)
    if (m && ENDPOINTS.has(m[1])) return runEndpoint(m[1], req, res, url)
    if (p === '/api/cover') {
      res.writeHead(200, { 'Content-Type': 'application/json' })
      return res.end('{"ok":true,"cover":null}')
    }
    if (p.startsWith('/api/')) {
      res.writeHead(404, { 'Content-Type': 'application/json' })
      return res.end('{"ok":false}')
    }
    return serveStatic(res, p)
  })
  .listen(PORT, () => console.log(`party-dev-server on http://localhost:${PORT}`))
