// ─────────────────────────────────────────────────────────────
//  Spotify Authentifizierung – Authorization Code Flow mit PKCE
//
//  Komplett client-seitig, kein Backend, kein Client Secret.
//  Docs: https://developer.spotify.com/documentation/web-api/tutorials/code-pkce-flow
// ─────────────────────────────────────────────────────────────

import type { AuthTokens } from './types'
import { lsGet, lsRemove, lsSet } from '../storage/storage'
import { tr } from '../i18n/i18n'

const AUTH_ENDPOINT = 'https://accounts.spotify.com/authorize'
const TOKEN_ENDPOINT = 'https://accounts.spotify.com/api/token'

// Scopes: Playlists lesen + (für den Konverter) neue Playlists anlegen/füllen.
const SCOPES = [
  'playlist-read-private',
  'playlist-read-collaborative',
  'playlist-modify-public',
  'playlist-modify-private',
]

const STORAGE_KEYS = {
  tokens: 'kr.auth.tokens',
  verifier: 'kr.auth.pkce_verifier',
} as const

/** Eigene Fehlerklasse, damit die UI Auth-Fehler klar behandeln kann. */
export class AuthError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AuthError'
  }
}

function getClientId(): string {
  const id = import.meta.env.VITE_SPOTIFY_CLIENT_ID
  if (!id || id === 'hier_deine_client_id_eintragen') {
    throw new AuthError(tr('err.authNoClientId'))
  }
  return id
}

/** true, wenn eine Client-ID konfiguriert ist (für Setup-Hinweise in der UI). */
export function isConfigured(): boolean {
  const id = import.meta.env.VITE_SPOTIFY_CLIENT_ID
  return Boolean(id) && id !== 'hier_deine_client_id_eintragen'
}

function getRedirectUri(): string {
  const fromEnv = import.meta.env.VITE_SPOTIFY_REDIRECT_URI
  if (fromEnv) return fromEnv
  // Fallback: aktuelle Origin + /callback
  return `${window.location.origin}/callback`
}

// ── PKCE Helfer ──────────────────────────────────────────────

function randomString(length: number): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_.-~'
  const values = crypto.getRandomValues(new Uint8Array(length))
  return Array.from(values, (v) => chars[v % chars.length]).join('')
}

async function sha256(input: string): Promise<ArrayBuffer> {
  const data = new TextEncoder().encode(input)
  return crypto.subtle.digest('SHA-256', data)
}

function base64UrlEncode(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (const b of bytes) binary += String.fromCharCode(b)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

// ── Token-Persistenz ─────────────────────────────────────────

function saveTokens(tokens: AuthTokens): void {
  lsSet(STORAGE_KEYS.tokens, JSON.stringify(tokens))
}

export function loadTokens(): AuthTokens | null {
  const raw = lsGet(STORAGE_KEYS.tokens)
  if (!raw) return null
  try {
    return JSON.parse(raw) as AuthTokens
  } catch {
    return null
  }
}

export function clearTokens(): void {
  lsRemove(STORAGE_KEYS.tokens)
  lsRemove(STORAGE_KEYS.verifier)
}

export function isLoggedIn(): boolean {
  return loadTokens() !== null
}

// ── Login: Redirect zu Spotify ───────────────────────────────

/**
 * Startet den Login-Flow: erzeugt PKCE-Verifier/Challenge und
 * leitet zum Spotify-Consent-Screen weiter.
 */
export async function login(): Promise<void> {
  const clientId = getClientId()
  const verifier = randomString(64)
  const challenge = base64UrlEncode(await sha256(verifier))

  // Verifier für den Callback zwischenspeichern.
  lsSet(STORAGE_KEYS.verifier, verifier)

  const params = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: getRedirectUri(),
    scope: SCOPES.join(' '),
    code_challenge_method: 'S256',
    code_challenge: challenge,
  })

  window.location.href = `${AUTH_ENDPOINT}?${params.toString()}`
}

// ── Callback: Code gegen Token tauschen ──────────────────────

/**
 * Prüft, ob die aktuelle URL ein OAuth-Callback ist
 * (enthält ?code=... oder ?error=...).
 */
export function isAuthCallback(): boolean {
  const params = new URLSearchParams(window.location.search)
  return params.has('code') || params.has('error')
}

// Merkt sich den laufenden/erledigten Code-Austausch. Verhindert, dass der
// Spotify-Autorisierungs-Code (nur EINMAL verwendbar) doppelt eingelöst wird –
// z. B. durch das doppelte Ausführen von Effects im React StrictMode (Dev).
let callbackPromise: Promise<void> | null = null

/**
 * Verarbeitet den OAuth-Callback: tauscht den Code gegen Tokens.
 * Idempotent – mehrfaches Aufrufen löst denselben Austausch nur einmal aus.
 * Wirft AuthError bei Fehlern. Nach Erfolg sind Tokens gespeichert.
 */
export function handleCallback(): Promise<void> {
  if (!callbackPromise) {
    callbackPromise = exchangeCodeForTokens()
  }
  return callbackPromise
}

async function exchangeCodeForTokens(): Promise<void> {
  const params = new URLSearchParams(window.location.search)

  const error = params.get('error')
  if (error) {
    throw new AuthError(tr('err.authCancelled', { error }))
  }

  const code = params.get('code')
  if (!code) throw new AuthError(tr('err.authNoCode'))

  const verifier = lsGet(STORAGE_KEYS.verifier)
  if (!verifier) {
    throw new AuthError(tr('err.authNoVerifier'))
  }

  const body = new URLSearchParams({
    client_id: getClientId(),
    grant_type: 'authorization_code',
    code,
    redirect_uri: getRedirectUri(),
    code_verifier: verifier,
  })

  let res: Response
  try {
    res = await fetch(TOKEN_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    })
  } catch {
    throw new AuthError(tr('err.authNetwork'))
  }

  if (!res.ok) {
    // Echten Spotify-Fehler für die Diagnose ausgeben.
    const bodyText = await res.text().catch(() => '')
    console.error('[Spotify Auth] Token-Austausch fehlgeschlagen', res.status, bodyText)
    let hint = ''
    if (bodyText.includes('invalid_grant')) {
      hint = tr('err.authHintGrant')
    } else if (bodyText.includes('redirect_uri')) {
      hint = tr('err.authHintRedirect')
    } else if (bodyText.includes('invalid_client')) {
      hint = tr('err.authHintClient')
    }
    throw new AuthError(tr('err.authExchange', { hint }))
  }

  const data = await res.json()
  saveTokens({
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  })

  lsRemove(STORAGE_KEYS.verifier)
}

// ── Token Refresh ────────────────────────────────────────────

/**
 * Liefert einen gültigen Access-Token. Erneuert ihn bei Bedarf
 * automatisch über den Refresh-Token.
 * Wirft AuthError, wenn keine gültige Sitzung (mehr) besteht.
 */
export async function getValidAccessToken(): Promise<string> {
  const tokens = loadTokens()
  if (!tokens) throw new AuthError(tr('err.spNotConnected'))

  // 60s Puffer, damit ein Request nicht mitten im Ablauf scheitert.
  if (Date.now() < tokens.expiresAt - 60_000) {
    return tokens.accessToken
  }

  // Token abgelaufen -> refreshen.
  const body = new URLSearchParams({
    client_id: getClientId(),
    grant_type: 'refresh_token',
    refresh_token: tokens.refreshToken,
  })

  let res: Response
  try {
    res = await fetch(TOKEN_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    })
  } catch {
    throw new AuthError(tr('err.authRefreshNetwork'))
  }

  if (!res.ok) {
    clearTokens()
    throw new AuthError(tr('err.spSession'))
  }

  const data = await res.json()
  const refreshed: AuthTokens = {
    accessToken: data.access_token,
    // Spotify liefert nicht immer einen neuen Refresh-Token mit.
    refreshToken: data.refresh_token ?? tokens.refreshToken,
    expiresAt: Date.now() + data.expires_in * 1000,
  }
  saveTokens(refreshed)
  return refreshed.accessToken
}
