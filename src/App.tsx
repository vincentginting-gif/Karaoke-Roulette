import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from './hooks/useAuth'
import { isConfigured } from './spotify/auth'
import {
  ApiError,
  fetchCurrentUserId,
  fetchPlaylists,
  fetchPlaylistTracks,
  searchTracksByAlbum,
  searchTracksByArtist,
  searchTracksByGenre,
  type CreatedPlaylist,
} from './spotify/api'
import type { Playlist, Track } from './spotify/types'
import { parseImportedJson, parseList, type ParsedLine } from './spotify/convert'
import { coverAt, prefetchCovers } from './spotify/itunes'
import {
  addUserPlaylist,
  buildShareLink,
  decodeSharePayload,
  deleteUserPlaylist,
  exportPlaylistsJson,
  importPlaylistsJson,
  importUserPlaylist,
  loadUserPlaylists,
  updateUserPlaylist,
  type UserPlaylist,
} from './data/userPlaylists'
import type { Genre } from './spotify/genres'
import {
  clearDrawnIds,
  loadActivePlaylist,
  loadAlbumLimit,
  loadAlbumNames,
  loadArtistLimit,
  loadArtistNames,
  loadDrawnIds,
  loadExcludedIds,
  saveActivePlaylist,
  saveAlbumLimit,
  saveAlbumNames,
  saveArtistLimit,
  saveArtistNames,
  saveDrawnIds,
  saveExcludedIds,
  lsGet,
  lsSet,
} from './storage/storage'
import { buildStrip, pickWinner, WINNER_INDEX } from './roulette/engine'
import { unlockAudio } from './roulette/audio'
import { GUEST_ID, loadGuestPlaylist } from './guest/guest'

import { Welcome } from './components/Welcome'
import { Home } from './components/Home'
import { Roulette } from './components/Roulette'
import { Result } from './components/Result'
import { Spinner } from './components/Spinner'
import { ErrorToast } from './components/ErrorToast'
import { SettingsPanel } from './components/SettingsPanel'
import { OfflineGuest, OfflineCustom } from './components/OfflineGuest'
import { useParty } from './party/useParty'
import { useLocalParty } from './party/localParty'
import { partyHealth, toLocalTime } from './party/partyClient'
import { LanguageSwitcher } from './components/LanguageSwitcher'
import { CloseIcon, GearIcon } from './components/icons'
import { tr, useI18n } from './i18n/i18n'

// Selten genutzte Bereiche erst bei Bedarf laden (kleinerer Start-Download):
// Spotify-Ansichten und der Party-Modus (inkl. QR-Code-Erzeugung).
const PlaylistPicker = lazy(() => import('./components/PlaylistPicker').then((m) => ({ default: m.PlaylistPicker })))
const SongManager = lazy(() => import('./components/SongManager').then((m) => ({ default: m.SongManager })))
const DiscoverPicker = lazy(() => import('./components/DiscoverPicker').then((m) => ({ default: m.DiscoverPicker })))
const ChipQueryPicker = lazy(() => import('./components/ChipQueryPicker').then((m) => ({ default: m.ChipQueryPicker })))
const PlaylistConverter = lazy(() =>
  import('./components/PlaylistConverter').then((m) => ({ default: m.PlaylistConverter })),
)
const PartyLobby = lazy(() => import('./components/PartyLobby').then((m) => ({ default: m.PartyLobby })))
const PartyJoin = lazy(() => import('./components/PartyLobby').then((m) => ({ default: m.PartyJoin })))
const PartyTurn = lazy(() => import('./components/PartyLobby').then((m) => ({ default: m.PartyTurn })))

type View =
  | 'home'
  | 'picker'
  | 'discover'
  | 'artist'
  | 'album'
  | 'convert'
  | 'offline'
  | 'offline-custom'
  | 'party-lobby'
  | 'party-join'
  | 'party-turn'
  | 'roulette'
  | 'result'
  | 'manage'

const DISCOVER_PREFIX = 'discover:'
const ARTIST_PREFIX = 'artist:'
const ALBUM_PREFIX = 'album:'
const CONVERT_PREFIX = 'convert:'
const CONVERT_TRACKS_KEY = 'kr.convert.tracks'

const ARTIST_SUGGESTIONS = [
  'Taylor Swift',
  'Ed Sheeran',
  'Queen',
  'ABBA',
  'Michael Jackson',
  'Rihanna',
  'Coldplay',
  'Die Ärzte',
]
const ALBUM_SUGGESTIONS = [
  'Thriller — Michael Jackson',
  '25 — Adele',
  'Rumours — Fleetwood Mac',
  '÷ — Ed Sheeran',
  'Back in Black — AC/DC',
  '1989 — Taylor Swift',
]

/** Baut eine synthetische "Playlist" für eine Entdecken-Auswahl. */
function makeDiscoverPlaylist(genre: Genre): Playlist {
  return {
    id: `${DISCOVER_PREFIX}${genre.query}`,
    name: `${genre.emoji} ${genre.label}`,
    imageUrl: null,
    trackCount: 0,
    ownerName: tr('owner.catalog'),
    ownerId: '',
    isOwn: true,
  }
}

/** Baut eine synthetische "Playlist" für eine Artist-Auswahl. */
function makeArtistPlaylist(names: string[]): Playlist {
  return {
    id: `${ARTIST_PREFIX}${names.join('|')}`,
    name: names.length === 1 ? `🎙️ ${names[0]}` : `🎙️ ${tr('source.artistsN', { n: names.length })}`,
    imageUrl: null,
    trackCount: 0,
    ownerName: names.join(', '),
    ownerId: '',
    isOwn: true,
  }
}

/** Baut eine synthetische "Playlist" für konvertierte Songs (aus dem Konverter). */
function makeConvertPlaylist(name: string, count: number, key?: string): Playlist {
  return {
    id: `${CONVERT_PREFIX}${key ?? name}`,
    name,
    imageUrl: null,
    trackCount: count,
    ownerName: tr('owner.converted'),
    ownerId: '',
    isOwn: true,
  }
}

/** Baut Offline-Tracks (ohne Cover) aus geparsten Zeilen – für Offline & Party. */
function buildOfflineTracks(lines: ParsedLine[]): Track[] {
  return lines.map((p, i) => ({
    id: `offline-${i}-${p.title}`,
    title: p.title,
    artist: p.artist || '—',
    coverUrl: null,
    spotifyUrl: `https://open.spotify.com/search/${encodeURIComponent(`${p.title} ${p.artist}`.trim())}`,
    album: '',
    durationMs: 0,
  }))
}

/** Baut die synthetische "Playlist" für den Gast-Modus. */
function makeGuestPlaylist(name: string): Playlist {
  return {
    id: GUEST_ID,
    name,
    imageUrl: null,
    trackCount: 0,
    ownerName: tr('owner.guest'),
    ownerId: '',
    isOwn: true,
  }
}

/** Baut eine synthetische "Playlist" für eine Album-Auswahl. */
function makeAlbumPlaylist(names: string[]): Playlist {
  return {
    id: `${ALBUM_PREFIX}${names.join('|')}`,
    name: names.length === 1 ? `💿 ${names[0]}` : `💿 ${tr('source.albumsN', { n: names.length })}`,
    imageUrl: null,
    trackCount: 0,
    ownerName: names.join(', '),
    ownerId: '',
    isOwn: true,
  }
}

const SOUND_KEY = 'kr.sound.enabled'
const SURPRISE_KEY = 'kr.surprise.enabled'

export function App() {
  const auth = useAuth()
  const { t } = useI18n()

  const [view, setView] = useState<View>('home')
  const [error, setError] = useState<string | null>(null)
  // Kurze Erfolgsmeldung (z. B. „Link kopiert").
  const [notice, setNotice] = useState<string | null>(null)

  // Gast-Modus (rollen ohne Spotify-Login)
  const [isGuest, setIsGuest] = useState(false)
  // Offline-Modus (eigener Bereich: „Playlist wechseln" führt zurück zur Playlist-Auswahl)
  const [isOffline, setIsOffline] = useState(false)
  const [guestName, setGuestName] = useState<string | null>(null)

  // Konvertierte Songs (aus dem Konverter, direkt im Roulette nutzbar)
  const [convertedTracks, setConvertedTracks] = useState<Track[]>([])

  // Eigene, gespeicherte Offline-Playlists
  const [userPlaylists, setUserPlaylists] = useState<UserPlaylist[]>(() => loadUserPlaylists())
  const [editingPlaylist, setEditingPlaylist] = useState<UserPlaylist | null>(null)

  // Party-Modus (live, mehrere Geräte – oder lokal auf einem Gerät)
  const [partyMode, setPartyMode] = useState(false)
  const [partyLocal, setPartyLocal] = useState(false) // lokal (ein Gerät) statt online
  const [partyPick, setPartyPick] = useState(false) // Playlist für die Party wählen
  const [partyPickMode, setPartyPickMode] = useState<'local' | 'online'>('local')
  const [partyEnabled, setPartyEnabled] = useState(false) // Server eingerichtet?
  const [partyJoinError, setPartyJoinError] = useState<string | null>(null)
  const [partyBusy, setPartyBusy] = useState(false)
  const [winnerRarity, setWinnerRarity] = useState<string | null>(null) // Party: synchrone Rarity
  const [resultRarity, setResultRarity] = useState<string | null>(null) // fürs Ergebnis

  // Playlists (nur bei Bedarf geladen)
  const [playlists, setPlaylists] = useState<Playlist[]>([])
  const [playlistsLoading, setPlaylistsLoading] = useState(false)

  // Aktive Playlist + deren Tracks
  const [activePlaylist, setActivePlaylist] = useState<Playlist | null>(null)
  const [tracks, setTracks] = useState<Track[]>([])
  const [tracksLoading, setTracksLoading] = useState(false)

  // Nachgeladene Album-Cover (iTunes) für Offline-Songs: trackId -> Bild-URL.
  const [coverMap, setCoverMap] = useState<Record<string, string>>({})
  // „Cover werden geladen…"-Moment vor dem ersten Spin (nur Offline-Start).
  const [preparingCovers, setPreparingCovers] = useState(false)
  const [coverProgress, setCoverProgress] = useState({ loaded: 0, total: 0 })

  // Eigene Spotify-User-ID (für Besitz-Erkennung der Playlists)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)

  // No-Repeat-Zustand
  const [drawnIds, setDrawnIds] = useState<Set<string>>(new Set())
  const [lastWinnerId, setLastWinnerId] = useState<string | null>(null)

  // Manuell entfernte (nicht ziehbare) Songs
  const [excludedIds, setExcludedIds] = useState<Set<string>>(new Set())

  // Roulette-Daten
  const [strip, setStrip] = useState<Track[]>([])
  const [winner, setWinner] = useState<Track | null>(null)

  // Einstellungen (persistent)
  const [soundEnabled, setSoundEnabled] = useState<boolean>(
    () => lsGet(SOUND_KEY) !== 'off',
  )
  const [surpriseMode, setSurpriseMode] = useState<boolean>(
    () => lsGet(SURPRISE_KEY) === 'on',
  )
  const [settingsOpen, setSettingsOpen] = useState(false)

  // Zuletzt genutzte Artists/Alben + Limits (Entdeckungs-Modi)
  const [artistNames, setArtistNames] = useState<string[]>(() => loadArtistNames())
  const [artistLimit, setArtistLimit] = useState<number>(() => loadArtistLimit())
  const [albumNames, setAlbumNames] = useState<string[]>(() => loadAlbumNames())
  const [albumLimit, setAlbumLimit] = useState<number>(() => loadAlbumLimit())

  // Ziehbarer Pool = alle Tracks ohne die manuell entfernten. Nachgeladene
  // Cover (coverMap) werden hier angewendet – so erscheinen sie auf dem
  // Roulette-Strip UND im Ergebnis, ohne die tracks-Ladelogik zu stören.
  // In einer Party KEINE lokalen Ausschlüsse: der Pool muss 1:1 zur Songliste
  // des Raums passen, sonst zeigt winnerIndex auf ein anderes Lied.
  const pool = useMemo(
    () =>
      tracks
        .filter((t) => partyMode || !excludedIds.has(t.id))
        // Karten/Listen brauchen keine 600-px-Cover -> 300 px spart Datenvolumen.
        .map((t) => (coverMap[t.id] ? { ...t, coverUrl: coverAt(coverMap[t.id], 300) } : t)),
    [tracks, excludedIds, coverMap, partyMode],
  )

  // Playlist fürs Home: Offline-Listen haben kein eigenes Bild -> zeige das
  // Cover des ersten geladenen Songs als Playlist-Cover.
  const homePlaylist = useMemo(() => {
    if (!activePlaylist || activePlaylist.imageUrl) return activePlaylist
    const firstCover = pool.find((tk) => tk.coverUrl)?.coverUrl ?? null
    return firstCover ? { ...activePlaylist, imageUrl: firstCover } : activePlaylist
  }, [activePlaylist, pool])

  // Alle Tracks inkl. nachgeladener Cover (für die Song-Verwaltung).
  const tracksWithCovers = useMemo(
    () => tracks.map((t) => (coverMap[t.id] ? { ...t, coverUrl: coverAt(coverMap[t.id], 300) } : t)),
    [tracks, coverMap],
  )

  const showError = useCallback((msg: string) => setError(msg), [])

  // ── Album-Cover (iTunes) für Offline-Songs nachladen ──
  // Offline-Songs (id "offline-…") haben kein eigenes Cover -> nachladen.
  useEffect(() => {
    const needing = tracks.filter(
      (t) => t.id.startsWith('offline-') && !t.coverUrl && !coverMap[t.id],
    )
    if (needing.length === 0) {
      setPreparingCovers(false)
      return
    }
    let cancelled = false
    setCoverProgress({ loaded: 0, total: needing.length })
    // Sicherheitsnetz: Ladeschirm nie länger als 12s blockieren.
    const safety = window.setTimeout(() => setPreparingCovers(false), 12000)
    // Treffer sammeln und gebündelt übernehmen (statt 2 Re-Renders pro Cover).
    let pending: Record<string, string> = {}
    let done = 0
    let flushTimer = 0
    const flush = () => {
      flushTimer = 0
      if (cancelled) return
      const batch = pending
      pending = {}
      if (Object.keys(batch).length) setCoverMap((prev) => ({ ...prev, ...batch }))
      setCoverProgress({ loaded: done, total: needing.length })
    }
    const schedule = () => {
      if (!flushTimer) flushTimer = window.setTimeout(flush, 200)
    }
    void prefetchCovers(
      needing.map((t) => ({ id: t.id, title: t.title, artist: t.artist })),
      (id, url) => {
        pending[id] = url
        schedule()
      },
      4,
      (d) => {
        done = d
        schedule()
      },
    ).finally(() => {
      window.clearTimeout(flushTimer)
      flush()
      if (!cancelled) setPreparingCovers(false)
    })
    return () => {
      cancelled = true
      window.clearTimeout(safety)
      window.clearTimeout(flushTimer)
    }
    // coverMap bewusst NICHT in den Deps: sonst Neustart bei jedem Cover.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tracks])

  // ── Fehler aus Auth-Hook übernehmen ──
  useEffect(() => {
    if (auth.error) setError(auth.error)
  }, [auth.error])

  // ── Gast-Quelle einmalig prüfen (für den Gast-Button auf der Homepage) ──
  useEffect(() => {
    let cancelled = false
    void loadGuestPlaylist().then((g) => {
      if (!cancelled && g) setGuestName(g.name)
    })
    return () => {
      cancelled = true
    }
  }, [])

  // ── Bei Verbindung: eigene User-ID holen + letzte Playlist wiederherstellen ──
  useEffect(() => {
    if (auth.status === 'connected') {
      void fetchCurrentUserId().then((id) => setCurrentUserId(id))
      const saved = loadActivePlaylist()
      if (saved) {
        setActivePlaylist(saved)
        setDrawnIds(loadDrawnIds(saved.id))
        setExcludedIds(loadExcludedIds(saved.id))
      }
    }
  }, [auth.status])

  // ── Tracks der aktiven Playlist laden ──
  useEffect(() => {
    if (!activePlaylist) return
    let cancelled = false

    async function load(pl: Playlist) {
      setTracksLoading(true)
      setError(null)
      try {
        const loaded = await loadTracksFor(pl)
        if (cancelled) return
        setTracks(loaded)
        if (loaded.length === 0) {
          let msg = t('error.emptyPlaylist')
          if (pl.id.startsWith(ARTIST_PREFIX)) msg = t('error.emptyArtist')
          else if (pl.id.startsWith(ALBUM_PREFIX)) msg = t('error.emptyAlbum')
          else if (pl.id.startsWith(DISCOVER_PREFIX)) msg = t('error.emptyGenre')
          showError(msg)
        }
      } catch (e) {
        if (cancelled) return
        handleApiError(e)
        setTracks([])
      } finally {
        if (!cancelled) setTracksLoading(false)
      }
    }

    void load(activePlaylist)
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePlaylist])

  function handleApiError(e: unknown) {
    if (e instanceof ApiError) {
      setError(e.message)
      if (e.needsReauth) auth.disconnect()
    } else {
      setError(t('err.unexpected'))
    }
  }

  /** Lädt Tracks je nach Quelle: Gast, Playlist, Genre, Artist oder Album. */
  function loadTracksFor(pl: Playlist): Promise<Track[]> {
    if (pl.id === GUEST_ID) {
      return loadGuestPlaylist().then((g) => g?.tracks ?? [])
    }
    if (pl.id.startsWith(ARTIST_PREFIX)) {
      // Namen + Limit aus dem Storage (mit der aktiven Quelle gespeichert).
      return searchTracksByArtist(loadArtistNames(), loadArtistLimit())
    }
    if (pl.id.startsWith(ALBUM_PREFIX)) {
      return searchTracksByAlbum(loadAlbumNames(), loadAlbumLimit())
    }
    if (pl.id.startsWith(DISCOVER_PREFIX)) {
      const query = pl.id.slice(DISCOVER_PREFIX.length)
      return searchTracksByGenre(query, 0)
    }
    if (pl.id.startsWith(CONVERT_PREFIX)) {
      // Konvertierte Songs: aus dem State oder (nach Reload) aus localStorage.
      if (convertedTracks.length > 0) return Promise.resolve(convertedTracks)
      try {
        return Promise.resolve(JSON.parse(lsGet(CONVERT_TRACKS_KEY) || '[]') as Track[])
      } catch {
        return Promise.resolve([])
      }
    }
    return fetchPlaylistTracks(pl)
  }

  // ── Playlists laden (für Picker) ──
  const loadPlaylists = useCallback(async () => {
    setPlaylistsLoading(true)
    setError(null)
    try {
      // Eigene User-ID sicherstellen (falls noch nicht geladen).
      const uid = currentUserId ?? (await fetchCurrentUserId())
      if (uid && uid !== currentUserId) setCurrentUserId(uid)
      const pls = await fetchPlaylists(uid)
      setPlaylists(pls)
    } catch (e) {
      handleApiError(e)
    } finally {
      setPlaylistsLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUserId])

  const openPicker = useCallback(() => {
    setView('picker')
    void loadPlaylists()
  }, [loadPlaylists])

  // Auto-Load der Playlists, wenn verbunden aber noch keine aktive Playlist.
  useEffect(() => {
    if (
      auth.status === 'connected' &&
      !activePlaylist &&
      playlists.length === 0 &&
      !playlistsLoading
    ) {
      void loadPlaylists()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth.status, activePlaylist])

  const selectPlaylist = useCallback((pl: Playlist) => {
    setIsOffline(false)
    setActivePlaylist(pl)
    saveActivePlaylist(pl)
    setDrawnIds(loadDrawnIds(pl.id))
    setExcludedIds(loadExcludedIds(pl.id))
    setLastWinnerId(null)
    setView('home')
  }, [])

  // ── Entdecken: Genre als Quelle wählen ──
  const selectDiscover = useCallback((genre: Genre) => {
    setIsOffline(false)
    const pl = makeDiscoverPlaylist(genre)
    setActivePlaylist(pl)
    saveActivePlaylist(pl)
    setDrawnIds(loadDrawnIds(pl.id))
    setExcludedIds(loadExcludedIds(pl.id))
    setLastWinnerId(null)
    setView('home') // Home zeigt den Spinner, während die Suche lädt
  }, [])

  // ── Artist-Modus: Artists als Quelle wählen ──
  const selectArtists = useCallback((names: string[], limit: number) => {
    setIsOffline(false)
    setArtistNames(names)
    setArtistLimit(limit)
    saveArtistNames(names) // vor dem Laden speichern (loadTracksFor liest sie)
    saveArtistLimit(limit)
    const pl = makeArtistPlaylist(names)
    setActivePlaylist(pl)
    saveActivePlaylist(pl)
    setDrawnIds(loadDrawnIds(pl.id))
    setExcludedIds(loadExcludedIds(pl.id))
    setLastWinnerId(null)
    setView('home')
  }, [])

  // ── Album-Modus: Alben als Quelle wählen ──
  const selectAlbums = useCallback((names: string[], limit: number) => {
    setIsOffline(false)
    setAlbumNames(names)
    setAlbumLimit(limit)
    saveAlbumNames(names)
    saveAlbumLimit(limit)
    const pl = makeAlbumPlaylist(names)
    setActivePlaylist(pl)
    saveActivePlaylist(pl)
    setDrawnIds(loadDrawnIds(pl.id))
    setExcludedIds(loadExcludedIds(pl.id))
    setLastWinnerId(null)
    setView('home')
  }, [])

  // ── Konverter: gefundene Songs DIREKT im Roulette nutzen (kein Schreibzugriff nötig) ──
  const useConvertedTracks = useCallback((name: string, trks: Track[]) => {
    setIsOffline(false)
    setConvertedTracks(trks)
    try {
      lsSet(CONVERT_TRACKS_KEY, JSON.stringify(trks))
    } catch {
      /* Speicher voll o. ä. – nicht kritisch, In-Memory reicht für die Sitzung. */
    }
    const pl = makeConvertPlaylist(name || tr('convert.defaultName'), trks.length)
    setActivePlaylist(pl)
    saveActivePlaylist(pl)
    setDrawnIds(new Set())
    setExcludedIds(loadExcludedIds(pl.id))
    setLastWinnerId(null)
    setView('home')
  }, [])

  // ── Offline-Modus: eingetippte Songs -> Roulette (kein Spotify) ──
  // `key` = stabile Kennung (z. B. „preset:top100"), damit gezogene/entfernte
  // Songs auch nach einem Sprachwechsel zur selben Playlist gehören.
  const startOffline = useCallback((name: string, lines: ParsedLine[], key?: string) => {
    const trks: Track[] = buildOfflineTracks(lines)
    setConvertedTracks(trks)
    lsSet(CONVERT_TRACKS_KEY, JSON.stringify(trks))
    const pl = makeConvertPlaylist(name || tr('offline.defaultName'), trks.length, key)
    setIsGuest(true) // wie Gast-Modus: umgeht Spotify-Login-Gates
    setIsOffline(true) // eigener Offline-Bereich (Navigation zurück zur Auswahl)
    setActivePlaylist(pl)
    saveActivePlaylist(pl)
    setDrawnIds(new Set())
    setExcludedIds(loadExcludedIds(pl.id))
    setLastWinnerId(null)
    // „Cover werden geladen…"-Moment zeigen, bis der Effekt (unten) fertig ist.
    setCoverProgress({ loaded: 0, total: trks.length })
    setPreparingCovers(true)
    setView('home')
  }, [])

  // ── Eigene Playlists (Offline): erstellen / spielen / bearbeiten / löschen ──
  const refreshUserPlaylists = useCallback(() => setUserPlaylists(loadUserPlaylists()), [])

  const startUserPlaylist = useCallback(
    (pl: UserPlaylist) => startOffline(pl.name, parseList(pl.songs.join('\n'), false)),
    [startOffline],
  )

  const openNewCustom = useCallback(() => {
    setEditingPlaylist(null)
    setView('offline-custom')
  }, [])

  const openEditCustom = useCallback((pl: UserPlaylist) => {
    setEditingPlaylist(pl)
    setView('offline-custom')
  }, [])

  const removeUserPlaylist = useCallback(
    (id: string) => {
      deleteUserPlaylist(id)
      refreshUserPlaylists()
    },
    [refreshUserPlaylists],
  )

  // Playlist per Link teilen (in Zwischenablage kopieren; Fallback: Prompt).
  const shareUser = useCallback(
    async (pl: UserPlaylist) => {
      const link = buildShareLink(pl)
      try {
        await navigator.clipboard.writeText(link)
        setNotice(t('offline.shareCopied'))
      } catch {
        window.prompt(t('offline.shareCopy'), link)
      }
    },
    [t],
  )

  // Alle eigenen Playlists als JSON-Datei sichern (Download).
  const exportUserPlaylists = useCallback(() => {
    const text = exportPlaylistsJson(loadUserPlaylists())
    const blob = new Blob([text], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'karaoke-playlists.json'
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }, [])

  // Playlists aus einer JSON-Datei wiederherstellen.
  const importUserPlaylistsFromFile = useCallback(
    async (file: File) => {
      try {
        const added = importPlaylistsJson(await file.text())
        refreshUserPlaylists()
        setNotice(added > 0 ? t('offline.importAdded', { n: added }) : t('offline.importNone'))
      } catch {
        setError(t('offline.importError'))
      }
    },
    [refreshUserPlaylists, t],
  )

  // Erfolgsmeldung nach kurzer Zeit automatisch ausblenden.
  useEffect(() => {
    if (!notice) return
    const id = setTimeout(() => setNotice(null), 3200)
    return () => clearTimeout(id)
  }, [notice])

  // Geteilten Link öffnen: Playlist aus #pl=… übernehmen und in die Offline-Ansicht.
  useEffect(() => {
    const m = /[#&]pl=([^&]+)/.exec(window.location.hash)
    if (!m) return
    // Hash entfernen, damit ein Reload nicht erneut importiert.
    history.replaceState(null, '', window.location.pathname + window.location.search)
    const shared = decodeSharePayload(m[1])
    if (!shared) {
      setView('offline')
      showError(t('offline.shareBroken'))
      return
    }
    const pl = importUserPlaylist(shared.name, shared.songs)
    refreshUserPlaylists()
    setView('offline')
    setNotice(pl ? t('offline.importedOne', { name: shared.name }) : t('offline.importHave'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Speichern: neu -> anlegen + direkt spielen; Bearbeiten -> aktualisieren + zurück.
  const saveCustom = useCallback(
    (name: string, lines: ParsedLine[]) => {
      const songs = lines.map((p) => (p.artist ? `${p.title} - ${p.artist}` : p.title))
      const finalName = name.trim() || t('offline.defaultName')
      if (editingPlaylist) {
        updateUserPlaylist(editingPlaylist.id, finalName, songs)
        const saved = loadUserPlaylists().find((p) => p.id === editingPlaylist.id)
        if (!saved || saved.songs.length !== songs.length) showError(t('offline.saveFailed'))
        refreshUserPlaylists()
        setEditingPlaylist(null)
        setView('offline')
      } else {
        const pl = addUserPlaylist(finalName, songs)
        // Speicher voll/blockiert? Dann ehrlich sagen (spielen geht trotzdem).
        if (!loadUserPlaylists().some((p) => p.id === pl.id)) showError(t('offline.saveFailed'))
        refreshUserPlaylists()
        setEditingPlaylist(null)
        startOffline(finalName, lines)
      }
    },
    [editingPlaylist, refreshUserPlaylists, startOffline, showError, t],
  )

  // ── Gespeicherte JSON-Datei importieren (aus dem Picker) ──
  const importSongsFile = useCallback(
    async (file: File) => {
      try {
        const parsed = parseImportedJson(await file.text())
        if (!parsed) {
          showError(t('convert.importFailed'))
          return
        }
        useConvertedTracks(parsed.name, parsed.tracks)
      } catch {
        showError(t('convert.importFailed'))
      }
    },
    [useConvertedTracks, showError, t],
  )

  // ── Konverter: neu erstellte Playlist direkt als Quelle nutzen ──
  const useConvertedPlaylist = useCallback((created: CreatedPlaylist, trackCount: number) => {
    setIsOffline(false)
    const pl: Playlist = {
      id: created.id,
      name: created.name,
      imageUrl: null,
      trackCount,
      ownerName: '',
      ownerId: currentUserId ?? '',
      isOwn: true,
    }
    setActivePlaylist(pl)
    saveActivePlaylist(pl)
    setDrawnIds(loadDrawnIds(pl.id))
    setExcludedIds(loadExcludedIds(pl.id))
    setLastWinnerId(null)
    // Frisch geladene Playlist-Liste erzwingen (die neue erscheint im Picker).
    setPlaylists([])
    setView('home')
  }, [currentUserId])

  // ── Gast-Modus starten / beenden ──
  const selectGuest = useCallback(async () => {
    const g = await loadGuestPlaylist()
    if (!g) {
      setError(t('err.guestUnavailable'))
      return
    }
    const pl = makeGuestPlaylist(g.name)
    setIsGuest(true)
    setIsOffline(false)
    setActivePlaylist(pl)
    setDrawnIds(loadDrawnIds(pl.id))
    setExcludedIds(loadExcludedIds(pl.id))
    setLastWinnerId(null)
    setView('home')
  }, [])

  const exitGuest = useCallback(() => {
    setIsGuest(false)
    setIsOffline(false)
    setActivePlaylist(null)
    setTracks([])
    setView('home')
  }, [])

  // „Playlist/Quelle wechseln": Offline -> zurück zur Offline-Auswahl,
  // Gast -> Gast beenden, sonst (Spotify) -> Playlist-Picker.
  const changeSource = useCallback(() => {
    if (isOffline) setView('offline')
    else if (isGuest) exitGuest()
    else openPicker()
  }, [isOffline, isGuest, exitGuest, openPicker])

  /** Aktuelle Playlist als Gast-Snapshot (JSON) herunterladen. */
  const exportGuest = useCallback(() => {
    if (!activePlaylist || tracks.length === 0) return
    const json = JSON.stringify({ name: activePlaylist.name, tracks }, null, 2)
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'guest-playlist.json'
    a.click()
    URL.revokeObjectURL(url)
  }, [activePlaylist, tracks])

  // ── Song ziehen (Roulette starten) ──
  const spin = useCallback(() => {
    if (pool.length === 0) {
      showError(tracks.length === 0 ? t('error.noSongs') : t('error.allExcluded'))
      return
    }
    if (soundEnabled) unlockAudio() // Audio nach User-Geste freischalten (nur mit Ton)

    try {
      const { winner: picked, didReset } = pickWinner(pool, drawnIds, lastWinnerId)

      // No-Repeat-Zustand aktualisieren (ggf. zurücksetzen).
      const nextDrawn = didReset ? new Set<string>() : new Set(drawnIds)
      nextDrawn.add(picked.id)
      setDrawnIds(nextDrawn)
      if (activePlaylist) saveDrawnIds(activePlaylist.id, nextDrawn)

      setWinner(picked)
      setStrip(buildStrip(pool, picked))
      setView('roulette')
    } catch {
      showError(t('error.pickFailed'))
    }
  }, [pool, tracks.length, drawnIds, lastWinnerId, activePlaylist, showError, t, soundEnabled])

  // ── Gezogene Songs zurücksetzen (wieder in den Pool) ──
  const resetDrawn = useCallback(() => {
    setDrawnIds(new Set())
    setLastWinnerId(null)
    if (activePlaylist) clearDrawnIds(activePlaylist.id)
  }, [activePlaylist])

  // ── Song aus dem Pool entfernen / zurückholen ──
  const toggleExclude = useCallback(
    (trackId: string) => {
      setExcludedIds((prev) => {
        const next = new Set(prev)
        if (next.has(trackId)) next.delete(trackId)
        else next.add(trackId)
        if (activePlaylist) saveExcludedIds(activePlaylist.id, next)
        return next
      })
    },
    [activePlaylist],
  )

  const toggleSurprise = useCallback(() => {
    setSurpriseMode((prev) => {
      const next = !prev
      lsSet(SURPRISE_KEY, next ? 'on' : 'off')
      return next
    })
  }, [])

  const onRouletteComplete = useCallback((rarity: string) => {
    setResultRarity(rarity)
    if (winner) setLastWinnerId(winner.id)
    setView('result')
  }, [winner])

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev
      lsSet(SOUND_KEY, next ? 'on' : 'off')
      return next
    })
  }, [])

  // ── Party-Modus (live, mehrere Geräte) ─────────────────────
  const consumedSeqRef = useRef(0) // letzter verarbeiteter Spin (event.seq)
  const spinTimerRef = useRef<number | null>(null)
  const partySongCountRef = useRef(0) // erkennt neu hinzugefügte Party-Songs
  const resumedRef = useRef(false) // Party nach Reload schon wiederhergestellt?
  // Spin/Weitergeben läuft gerade – sperrt Doppel-Tippen.
  const [partyActionBusy, setPartyActionBusy] = useState(false)
  const actionBusyRef = useRef(false)
  const busyTimerRef = useRef<number | null>(null)
  const partyBusyRef = useRef(false)

  const setActionBusy = useCallback((v: boolean) => {
    actionBusyRef.current = v
    setPartyActionBusy(v)
    if (busyTimerRef.current) window.clearTimeout(busyTimerRef.current)
    // Sicherheitsnetz: nie länger als 8 s gesperrt.
    if (v) busyTimerRef.current = window.setTimeout(() => setActionBusy(false), 8000)
  }, [])

  const clearSpinTimer = () => {
    if (spinTimerRef.current) window.clearTimeout(spinTimerRef.current)
    spinTimerRef.current = null
  }

  const onlineParty = useParty({
    onGone: () => {
      clearSpinTimer()
      setPartyMode(false)
      setPartyLocal(false)
      setView('offline')
      showError(t('party.err.gone'))
    },
  })
  const localParty = useLocalParty()
  // Aktiver „Treiber": lokal (ein Gerät) oder online (mehrere Geräte).
  const party = partyLocal ? localParty : onlineParty

  // Party-Auswahlmodus endet, sobald man die Playlist-Übersicht verlässt.
  useEffect(() => {
    if (view !== 'offline') setPartyPick(false)
  }, [view])

  // Server eingerichtet? (Feature-Flag – Online-Party nur dann anbieten)
  useEffect(() => {
    let cancelled = false
    void partyHealth().then((ok) => {
      if (!cancelled) setPartyEnabled(ok)
    })
    return () => {
      cancelled = true
    }
  }, [])

  // Songs als spielbare Tracks – GENAU 1 Track pro Song (Index-Treue zum
  // Server, damit winnerIndex überall dasselbe Lied trifft).
  const partyTracksFromSongs = (songs: string[]) =>
    buildOfflineTracks(songs.map((s) => parseList(s, false)[0] ?? { title: s, artist: '' }))

  // Songs (vom Server) als spielbare Tracks bereitstellen.
  const mountPartyTracks = useCallback((name: string, songs: string[]) => {
    const trks = partyTracksFromSongs(songs)
    partySongCountRef.current = songs.length
    setConvertedTracks(trks)
    setTracks(trks)
    const pl = makeConvertPlaylist(name || t('party.defaultName'), trks.length)
    setActivePlaylist(pl)
    saveActivePlaylist(pl)
    setIsGuest(true)
    setDrawnIds(new Set())
    setExcludedIds(new Set())
    setLastWinnerId(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t])

  /** Party-Fehlercode -> verständliche Meldung. */
  const partyErrorText = useCallback(
    (err: unknown) => {
      switch ((err as { code?: string } | null)?.code) {
        case 'network':
          return t('party.err.network')
        case 'not_your_turn':
          return t('party.err.notYourTurn')
        case 'too_many_players':
          return t('party.err.tooManyPlayers')
        case 'too_many_songs':
          return t('party.err.tooManySongs')
        case 'rate_limited':
          return t('party.err.rateLimited')
        case 'busy':
          return t('party.err.busy')
        case 'not_owner':
        case 'not_host':
          return t('party.err.notAllowed')
        default:
          return t('party.err.action')
      }
    },
    [t],
  )

  /** Party-Aktion ausführen; Fehler als Meldung statt still zu scheitern. */
  const runPartyAction = useCallback(
    async (fn: () => Promise<unknown>) => {
      try {
        await fn()
      } catch (err) {
        const c = (err as { code?: string } | null)?.code
        if (c === 'stale' || c === 'room_not_found') return // schon erledigt bzw. eigene Meldung
        showError(partyErrorText(err))
      }
    },
    [partyErrorText, showError],
  )

  // Spin: gesperrt, bis die Animation startet (kein Doppel-Spin).
  const partySpin = useCallback(async () => {
    if (actionBusyRef.current) return
    if (soundEnabled) unlockAudio()
    setActionBusy(true)
    try {
      await party.spin()
    } catch (err) {
      setActionBusy(false)
      const c = (err as { code?: string } | null)?.code
      if (c !== 'stale' && c !== 'room_not_found') showError(partyErrorText(err))
    }
  }, [party, soundEnabled, setActionBusy, showError, partyErrorText])

  // Weitergeben (bzw. als Gastgeber überspringen) -> Übergangsscreen.
  const partyPass = useCallback(
    async (asHost: boolean) => {
      if (actionBusyRef.current) return
      if (soundEnabled) unlockAudio()
      setActionBusy(true)
      try {
        await (asHost ? party.skip() : party.next())
        setView('party-turn')
      } catch (err) {
        const c = (err as { code?: string } | null)?.code
        if (c === 'stale') setView('party-turn') // ein anderes Gerät war schneller
        else if (c !== 'room_not_found') showError(partyErrorText(err))
      } finally {
        setActionBusy(false)
      }
    },
    [party, soundEnabled, setActionBusy, showError, partyErrorText],
  )

  // Party betreten (gemeinsamer Teil für neu / beitreten / wiederherstellen).
  const enterParty = useCallback(
    (local: boolean, state: { meta: { name: string; songs: string[] }; event: { seq: number } | null }) => {
      mountPartyTracks(state.meta.name, state.meta.songs)
      consumedSeqRef.current = state.event?.seq ?? 0
      resumedRef.current = true
      setPartyLocal(local)
      setPartyMode(true)
      setPartyPick(false)
      setView('party-lobby')
    },
    [mountPartyTracks],
  )

  // Lokale Party (ein Gerät, kein Server).
  const createLocalParty = useCallback(
    (name: string, songs: string[]) => {
      onlineParty.leave()
      localParty.create(name, songs)
      enterParty(true, { meta: { name, songs }, event: null })
    },
    [localParty, onlineParty, enterParty],
  )

  // Online-Party (mehrere Geräte, braucht den Party-Server).
  const createOnlineParty = useCallback(
    async (name: string, songs: string[]) => {
      if (!partyEnabled) {
        showError(t('party.err.disabled'))
        return
      }
      if (partyBusyRef.current) return // Doppel-Tippen erzeugt keinen zweiten Raum
      partyBusyRef.current = true
      setPartyBusy(true)
      try {
        localParty.leave()
        const state = await onlineParty.create({
          name: name || t('party.defaultName'),
          songs,
          order: 'manual',
          noRepeat: true,
          initialNames: [],
        })
        enterParty(false, state)
      } catch (err) {
        showError((err as { code?: string })?.code === 'rate_limited' ? t('party.err.rateLimited') : t('party.err.create'))
      } finally {
        partyBusyRef.current = false
        setPartyBusy(false)
      }
    },
    [partyEnabled, onlineParty, localParty, enterParty, showError, t],
  )

  const joinParty = useCallback(
    async (code: string) => {
      if (partyBusyRef.current) return
      partyBusyRef.current = true
      setPartyBusy(true)
      setPartyJoinError(null)
      try {
        localParty.leave()
        const state = await onlineParty.join(code)
        enterParty(false, state)
      } catch (e) {
        const c = (e as { code?: string }).code
        setPartyJoinError(
          c === 'room_not_found'
            ? t('party.err.notFound')
            : c === 'rate_limited'
              ? t('party.err.rateLimited')
              : c === 'network'
                ? t('party.err.network')
                : t('party.err.join'),
        )
        if (view !== 'party-join') setView('party-join')
      } finally {
        partyBusyRef.current = false
        setPartyBusy(false)
      }
    },
    [onlineParty, localParty, enterParty, t, view],
  )

  const leaveParty = useCallback(() => {
    clearSpinTimer()
    onlineParty.leave()
    localParty.leave()
    partySongCountRef.current = 0
    setActionBusy(false)
    setPartyMode(false)
    setPartyLocal(false)
    setPartyPick(false)
    setView('offline')
  }, [onlineParty, localParty, setActionBusy])

  // Verlassen mit Rückfrage (Namen & Spielstand gehen sonst verloren).
  const confirmLeaveParty = useCallback(() => {
    if (window.confirm(t('party.leaveConfirm'))) leaveParty()
  }, [leaveParty, t])

  // Nach einem Reload: laufende Party automatisch wieder aufnehmen.
  useEffect(() => {
    if (resumedRef.current || partyMode) return
    if (localParty.restored && localParty.state) {
      enterParty(true, localParty.state)
    } else if (onlineParty.restored && onlineParty.state) {
      enterParty(false, onlineParty.state)
    }
  }, [localParty.restored, localParty.state, onlineParty.restored, onlineParty.state, partyMode, enterParty])

  // Aus dem Ergebnis zurück in die Lobby (Sicherheits-/„Zur Party"-Knopf).
  const backToLobby = useCallback(() => setView('party-lobby'), [])

  const partyJoinLink = onlineParty.session?.code
    ? `${location.origin}${location.pathname}#party=${onlineParty.session.code}`
    : ''

  const copyPartyLink = useCallback(async () => {
    if (!partyJoinLink) return
    try {
      await navigator.clipboard.writeText(partyJoinLink)
      setNotice(t('party.linkCopied'))
    } catch {
      window.prompt(t('party.copyLink'), partyJoinLink)
    }
  }, [partyJoinLink, t])

  // Playlist für die Party wählen (Klick auf eine Playlist -> Party starten).
  const handleOfflineStart = useCallback(
    (name: string, lines: ParsedLine[], key?: string) => {
      if (!partyPick) return startOffline(name, lines, key)
      const songs = lines.map((p) => (p.artist ? `${p.title} - ${p.artist}` : p.title))
      if (partyPickMode === 'online') void createOnlineParty(name, songs)
      else createLocalParty(name, songs)
    },
    [partyPick, partyPickMode, createOnlineParty, createLocalParty, startOffline],
  )
  const handleUserStart = useCallback(
    (pl: UserPlaylist) => {
      if (!partyPick) return startUserPlaylist(pl)
      if (partyPickMode === 'online') void createOnlineParty(pl.name, pl.songs)
      else createLocalParty(pl.name, pl.songs)
    },
    [partyPick, partyPickMode, createOnlineParty, createLocalParty, startUserPlaylist],
  )

  // Neuer Spin -> Animation auslösen (online: synchron über event.startAt).
  useEffect(() => {
    const ev = party.state?.event
    if (!partyMode || !ev) return
    if (ev.seq <= consumedSeqRef.current) return
    const winnerTrack = pool[ev.winnerIndex]
    if (!winnerTrack) return // Pool noch nicht bereit -> nächster Effektlauf
    consumedSeqRef.current = ev.seq
    setActionBusy(false)
    setWinner(winnerTrack)
    setStrip(buildStrip(pool, winnerTrack))
    setWinnerRarity(ev.rarity)
    const delay = partyLocal ? 0 : Math.max(0, toLocalTime(ev.startAt) - Date.now())
    clearSpinTimer()
    spinTimerRef.current = window.setTimeout(() => setView('roulette'), Math.min(delay, 4000))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [party.state?.event?.seq, partyMode, pool])

  // Turn wurde weitergegeben, während das Ergebnis noch zu sehen ist ->
  // Übergangsscreen (zählt über turnSeq, klappt also auch, wenn dieselbe
  // Person nochmal dran ist).
  useEffect(() => {
    if (!partyMode || view !== 'result') return
    const st = party.state
    if (st?.event && st.turnSeq !== st.event.turnSeq) setView('party-turn')
  }, [partyMode, view, party.state?.turnSeq, party.state?.event?.turnSeq])

  // Neu hinzugefügte Party-Songs -> spielbaren Pool aktualisieren.
  useEffect(() => {
    if (!partyMode || !party.state) return
    const songs = party.state.meta.songs
    if (songs.length === partySongCountRef.current) return
    partySongCountRef.current = songs.length
    const trks = partyTracksFromSongs(songs)
    setConvertedTracks(trks)
    setTracks(trks)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [party.state?.meta.songs.length, partyMode])

  // Geteilten Party-Link öffnen (#party=CODE) -> automatisch beitreten.
  useEffect(() => {
    const m = /[#&]party=([A-Za-z0-9]{4,8})/.exec(window.location.hash)
    if (!m) return
    history.replaceState(null, '', window.location.pathname + window.location.search)
    resumedRef.current = true // Link hat Vorrang vor einer gespeicherten Party
    void joinParty(m[1].toUpperCase())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Abgeleitete Party-Infos. Lokal (ein Gerät) ist immer „ich dran".
  const partyCurrent = party.state ? party.state.players[party.state.turnIndex] : undefined
  const isMyTurn = partyLocal ? true : Boolean(partyCurrent?.mine)

  // ── Rendering ──────────────────────────────────────────────

  // Verbleibende ziehbare Songs (im Pool, noch nicht gezogen).
  const drawnInPool = pool.filter((t) => drawnIds.has(t.id)).length
  const remaining = Math.max(0, pool.length - drawnInPool)

  let content: React.ReactNode

  if (view === 'offline') {
    // Offline-Modus: unabhängig vom Login-Status erreichbar.
    content = (
      <OfflineGuest
        onStart={handleOfflineStart}
        onNew={openNewCustom}
        userPlaylists={userPlaylists}
        onStartUser={handleUserStart}
        onEditUser={openEditCustom}
        onDeleteUser={removeUserPlaylist}
        onShareUser={shareUser}
        onExport={exportUserPlaylists}
        onImportFile={importUserPlaylistsFromFile}
        partyEnabled={partyEnabled}
        partyPick={partyPick}
        partyPickMode={partyPickMode}
        partyBusy={partyBusy}
        onStartLocalParty={() => {
          setPartyPickMode('local')
          setPartyPick(true)
        }}
        onStartOnlineParty={() => {
          setPartyPickMode('online')
          setPartyPick(true)
        }}
        onCancelParty={() => setPartyPick(false)}
        onJoinParty={() => {
          setPartyJoinError(null)
          setView('party-join')
        }}
      />
    )
  } else if (view === 'offline-custom') {
    content = <OfflineCustom initial={editingPlaylist} onSave={saveCustom} />
  } else if (view === 'party-join') {
    content = <PartyJoin onJoin={joinParty} error={partyJoinError} busy={partyBusy} />
  } else if (view === 'party-turn' && party.state) {
    content = (
      <PartyTurn
        singer={partyCurrent?.name ?? '—'}
        names={party.state.players.map((p) => p.name)}
        isMyTurn={isMyTurn}
        canSkip={!partyLocal && party.isHost && !isMyTurn}
        busy={partyActionBusy}
        connectionLost={party.connectionLost}
        ready={pool.length > 0}
        soundEnabled={soundEnabled}
        onSpin={partySpin}
        onSkip={() => void partyPass(true)}
        onBackToLobby={backToLobby}
      />
    )
  } else if (view === 'party-lobby' && party.state) {
    content = (
      <PartyLobby
        state={party.state}
        isHost={party.isHost}
        isMyTurn={isMyTurn}
        canSkip={!partyLocal && party.isHost && !isMyTurn}
        busy={partyActionBusy}
        connectionLost={party.connectionLost}
        local={partyLocal}
        joinLink={partyJoinLink}
        ready={pool.length > 0}
        onAddName={(n) => runPartyAction(() => party.addName(n))}
        onRemoveName={(id) => runPartyAction(() => party.removeName(id))}
        onAddSong={(s) => runPartyAction(() => party.addSong(s))}
        onSetOrder={(o) => runPartyAction(() => party.setOrder(o))}
        onSetNoRepeat={(v) => runPartyAction(() => party.setNoRepeat(v))}
        onSpin={partySpin}
        onSkip={() => void partyPass(true)}
        onCopyLink={copyPartyLink}
        onLeave={confirmLeaveParty}
      />
    )
  } else if (auth.status === 'checking' && !isGuest) {
    content = <Spinner label={t('app.checking')} />
  } else if (auth.status === 'disconnected' && !isGuest) {
    content = (
      <Welcome
        connected={false}
        onConnect={isConfigured() ? auth.connect : undefined}
        guestAvailable={Boolean(guestName)}
        onGuest={selectGuest}
        onOffline={() => setView('offline')}
      />
    )
  } else if (view === 'discover') {
    content = (
      <DiscoverPicker
        loading={tracksLoading}
        onStart={selectDiscover}
        onCancel={() => setView('picker')}
      />
    )
  } else if (view === 'artist') {
    content = (
      <ChipQueryPicker
        title={t('artist.title')}
        subtitle={t('artist.subtitle')}
        itemNoun={t('artist.noun')}
        placeholder={t('artist.placeholder')}
        suggestions={ARTIST_SUGGESTIONS}
        initialItems={artistNames}
        initialLimit={artistLimit}
        loading={tracksLoading}
        onStart={selectArtists}
        onCancel={() => setView('picker')}
      />
    )
  } else if (view === 'album') {
    content = (
      <ChipQueryPicker
        title={t('album.title')}
        subtitle={t('album.subtitle')}
        itemNoun={t('album.noun')}
        placeholder={t('album.placeholder')}
        secondaryPlaceholder={t('album.secondary')}
        suggestions={ALBUM_SUGGESTIONS}
        initialItems={albumNames}
        initialLimit={albumLimit}
        loading={tracksLoading}
        onStart={selectAlbums}
        onCancel={() => setView('picker')}
      />
    )
  } else if (view === 'convert') {
    content = (
      <PlaylistConverter
        userId={currentUserId}
        onError={showError}
        onCancel={() => setView('picker')}
        onUsePlaylist={useConvertedPlaylist}
        onUseTracks={useConvertedTracks}
      />
    )
  } else if (view === 'picker') {
    content = (
      <PlaylistPicker
        playlists={playlists}
        loading={playlistsLoading}
        onSelect={selectPlaylist}
        onDiscover={() => setView('discover')}
        onArtists={() => setView('artist')}
        onAlbums={() => setView('album')}
        onConvert={() => setView('convert')}
        onImport={importSongsFile}
        onOffline={() => setView('offline')}
        onCancel={activePlaylist ? () => setView('home') : undefined}
      />
    )
  } else if (view === 'manage' && activePlaylist) {
    content = (
      <SongManager
        playlist={homePlaylist ?? activePlaylist}
        tracks={tracksWithCovers}
        excludedIds={excludedIds}
        onToggleExclude={toggleExclude}
      />
    )
  } else if (!activePlaylist) {
    // Homepage nach Verbindung, bevor eine Playlist gewählt ist.
    content = (
      <Welcome connected onStart={() => setView('picker')} />
    )
  } else if (view === 'roulette' && winner) {
    content = (
      <Roulette
        strip={strip}
        winnerIndex={WINNER_INDEX}
        soundEnabled={soundEnabled}
        surprise={surpriseMode}
        rarity={partyMode ? winnerRarity : null}
        singer={partyMode ? party.state?.event?.singer ?? null : null}
        title={(homePlaylist ?? activePlaylist).name}
        onComplete={onRouletteComplete}
      />
    )
  } else if (view === 'result' && winner) {
    content = (
      <Result
        track={winner}
        rarity={resultRarity}
        onAgain={spin}
        party={
          partyMode && party.state
            ? {
                singer: party.state.event?.singer ?? '—',
                canNext: isMyTurn,
                busy: partyActionBusy,
                onNext: () => void partyPass(false),
                onAgain: partySpin,
                onBackToLobby: backToLobby,
              }
            : undefined
        }
      />
    )
  } else if (preparingCovers) {
    // Kurzer „Cover werden geladen…"-Moment vor dem ersten Spin.
    content = (
      <section className="stage stage-center fade-in cover-loading">
        <p className="cover-loading-title">{t('offline.loadingCovers')}</p>
        <div className="conv-progress-bar cover-loading-bar">
          <div
            className="conv-progress-fill"
            style={{
              width: `${coverProgress.total ? (coverProgress.loaded / coverProgress.total) * 100 : 0}%`,
            }}
          />
        </div>
        <p className="cover-loading-count">
          {coverProgress.loaded}/{coverProgress.total}
        </p>
        <button className="btn btn-ghost" onClick={() => setPreparingCovers(false)}>
          {t('offline.skipCovers')}
        </button>
      </section>
    )
  } else {
    // view === 'home'
    content = tracksLoading ? (
      <Spinner label={t('app.loadingSongs')} />
    ) : (
      <Home
        playlist={homePlaylist ?? activePlaylist}
        preview={pool.slice(0, 7)}
        onSpin={spin}
        onManageSongs={() => setView('manage')}
        onReset={resetDrawn}
        remaining={remaining}
        total={pool.length}
      />
    )
  }

  const showSettingsButton = Boolean(activePlaylist) && (auth.status === 'connected' || isGuest)

  // Zurück-Button (oben rechts) je nach Ansicht.
  let onBack: (() => void) | undefined
  if (view === 'home' && activePlaylist) onBack = changeSource
  // Zurück aus der Auswahl nur, wenn es eine Playlist zum Weiterspielen gibt
  // (sonst gäbe es eine Schleife Auswahl ⇄ Start).
  else if (view === 'offline' && activePlaylist) onBack = () => setView('home')
  else if (view === 'offline-custom') onBack = () => setView('offline')
  else if (view === 'party-join') onBack = () => setView('offline')
  else if (view === 'party-lobby') onBack = confirmLeaveParty
  else if (view === 'party-turn') onBack = () => setView('party-lobby')
  else if (view === 'manage') onBack = () => setView('home')
  else if (view === 'result') onBack = partyMode ? backToLobby : () => setView('home')

  return (
    <Shell
      onOpenSettings={showSettingsButton ? () => setSettingsOpen(true) : undefined}
      onBack={onBack}
    >
      <Suspense fallback={<Spinner />}>{content}</Suspense>
      {error && <ErrorToast message={error} onDismiss={() => setError(null)} />}
      {notice && (
        <div className="toast toast-ok" role="status">
          <span className="toast-text">{notice}</span>
          <button className="toast-close" onClick={() => setNotice(null)} aria-label={t('common.dismiss')}>
            <CloseIcon className="toast-close-icon" />
          </button>
        </div>
      )}
      {settingsOpen && (
        <SettingsPanel
          soundEnabled={soundEnabled}
          onToggleSound={toggleSound}
          surpriseMode={surpriseMode}
          onToggleSurprise={toggleSurprise}
          drawnCount={drawnInPool}
          onReset={resetDrawn}
          isGuest={isGuest}
          canExportGuest={!isGuest && tracks.length > 0}
          onExportGuest={() => {
            setSettingsOpen(false)
            exportGuest()
          }}
          inParty={partyMode}
          onExitGuest={() => {
            setSettingsOpen(false)
            // In einer Party heißt „zurück" erst die Party verlassen.
            if (partyMode) confirmLeaveParty()
            else exitGuest()
          }}
          onClose={() => setSettingsOpen(false)}
          onDisconnect={() => {
            setSettingsOpen(false)
            auth.disconnect()
          }}
        />
      )}
    </Shell>
  )
}

// ── Layout-Hülle mit Header (Einstellungen) ──────────────────

interface ShellProps {
  children: React.ReactNode
  onOpenSettings?: () => void
  /** Zurück-Aktion (oben rechts). Kein Button, wenn nicht gesetzt. */
  onBack?: () => void
}

function Shell({ children, onOpenSettings, onBack }: ShellProps) {
  const { t } = useI18n()
  return (
    <div className="app">
      <div className="bg-glow" aria-hidden="true" />
      <header className="app-header">
        {/* Links: Sprache + Einstellungen */}
        <div className="app-header-left">
          <LanguageSwitcher className="lang-switch-header" />
          {onOpenSettings && (
            <button
              className="icon-btn"
              onClick={onOpenSettings}
              title={t('settings.title')}
              aria-label={t('settings.title')}
            >
              <GearIcon className="icon-btn-svg" />
            </button>
          )}
        </div>
        {/* Rechts: Zurück */}
        <div className="app-header-right">
          {onBack && (
            <button className="header-back" onClick={onBack} aria-label={t('common.back')}>
              <span className="header-back-label">{t('common.back')}</span>
            </button>
          )}
        </div>
      </header>
      <main className="app-main">{children}</main>
    </div>
  )
}
