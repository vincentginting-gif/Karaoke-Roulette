import { useEffect, useRef, useState } from 'react'
import type { Track } from '../spotify/types'
import { useI18n } from '../i18n/i18n'
import { fetchPlatformLinks, songlinkPageUrl, type PlatformLink } from '../spotify/odesli'
import { cachedCover, coverAt, fetchCover } from '../spotify/itunes'
import { AlbumCover } from './AlbumCover'
import { ExternalIcon } from './icons'

interface PartyResult {
  /** Name der Person, die jetzt singt. */
  singer: string
  /** Darf dieses Gerät weitergeben (ist der/die Sänger:in dran)? */
  canNext: boolean
  /** Aktion läuft (Doppel-Tippen gesperrt). */
  busy: boolean
  /** Turn an die nächste Person übergeben. */
  onNext: () => void
  /** Nochmal spinnen (gleiche Person, weiter spinnen). */
  onAgain: () => void
  /** Zurück in die Party-Lobby (immer verfügbar). */
  onBackToLobby: () => void
}

interface ResultProps {
  track: Track
  onAgain: () => void
  /** Party-Modus: Sänger:in anzeigen + „Nächster"-Button statt „nochmal". */
  party?: PartyResult
  /** Seltenheit des Gewinners (färbt Cover-Rahmen und Plakette). */
  rarity?: string | null
}

/** Ergebnisbereich – prominente Präsentation des Gewinner-Songs. */
export function Result({ track, onAgain, party, rarity }: ResultProps) {
  const { t } = useI18n()
  // Fokus auf den Songtitel: Screenreader sagen das Ergebnis an, Tastatur
  // landet direkt bei den Aktionen.
  const titleRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true })
  }, [track.id])
  const [links, setLinks] = useState<PlatformLink[]>([])

  // Echte Spotify-Track-ID? (22 Base62-Zeichen). Offline-Songs haben keine –
  // dann wird „Öffnen" zur Spotify-Suche und die Cross-Plattform-Links entfallen.
  const isRealTrack = /^[A-Za-z0-9]{22}$/.test(track.id)

  // YouTube-Suche nach der Karaoke-Version (Instrumental + Text) – ohne Login.
  const artistPart = track.artist && track.artist !== '—' ? ` ${track.artist}` : ''
  const karaokeUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    `${track.title}${artistPart} karaoke`,
  )}`

  // Offline-Songs haben kein eigenes Cover -> echtes Cover (iTunes)
  // nachladen, damit der Gewinner ein passendes Cover hat.
  const isPlaceholder = !track.coverUrl || track.coverUrl.startsWith('quad:')
  const [cover, setCover] = useState<string | null>(
    isPlaceholder ? cachedCover(track.title, track.artist) ?? track.coverUrl : track.coverUrl,
  )
  useEffect(() => {
    if (!isPlaceholder) {
      setCover(track.coverUrl)
      return
    }
    const hit = cachedCover(track.title, track.artist)
    setCover(hit ?? track.coverUrl)
    if (hit) return
    let cancelled = false
    void fetchCover(track.title, track.artist).then((u) => {
      if (!cancelled && u) setCover(u)
    })
    return () => {
      cancelled = true
    }
  }, [track.id, track.title, track.artist, track.coverUrl, isPlaceholder])

  // Best-Effort: direkte Links zu anderen Plattformen laden. Bei Fehler
  // (CORS/Netzwerk) bleibt es beim universellen „song.link"-Button.
  useEffect(() => {
    if (!isRealTrack) return
    let cancelled = false
    setLinks([])
    fetchPlatformLinks(track.spotifyUrl)
      .then((l) => {
        if (!cancelled) setLinks(l)
      })
      .catch(() => {
        /* still: universeller Button reicht */
      })
    return () => {
      cancelled = true
    }
  }, [track.spotifyUrl, isRealTrack])

  return (
    <section className="stage stage-center result result-in k-result" data-rarity={rarity || undefined}>
      {party ? (
        <p className="result-singer-banner">{t('party.sings', { name: party.singer })}</p>
      ) : (
        <p className="result-kicker">{t('result.kicker')}</p>
      )}

      <div className="result-cover-wrap glow-strong">
        <AlbumCover url={coverAt(cover, 600)} alt={`${track.title} – ${track.artist}`} className="result-cover" />
      </div>

      {rarity && <p className="k-pill">{t(`rarity.${rarity}`)}</p>}

      <h2 className="result-title" ref={titleRef} tabIndex={-1}>
        {track.title}
      </h2>
      <p className="result-artist">{track.artist}</p>

      {/* Zum Singen: Karaoke-Version (Begleitmusik + Text) + Spotify */}
      <div className="result-links">
        <a
          className="btn btn-karaoke"
          href={karaokeUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t('result.karaokeAria', { title: track.title })}
        >
          {t('result.karaoke')}
        </a>
        {/* Als echter Link (statt window.open) – funktioniert auf PC und Handy. */}
        <a
          className="btn btn-spotify"
          href={track.spotifyUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={isRealTrack ? t('result.open') : t('result.search')}
        >
          <ExternalIcon className="btn-icon" />
          {t('result.spotifyShort')}
        </a>
        {!party && (
          <button className="btn btn-ghost result-again" onClick={onAgain}>
            {t('result.again')}
          </button>
        )}
      </div>

      {party && (
      <div className="result-actions">
        {(
          party.canNext ? (
            <>
              <button className="btn btn-ghost" onClick={party.onAgain} disabled={party.busy}>
                {t('party.again')}
              </button>
              <button className="btn btn-primary" onClick={party.onNext} disabled={party.busy}>
                {t('party.next')}
              </button>
            </>
          ) : (
            <span className="result-wait">{t('party.waitNext', { name: party.singer })}</span>
          )
        )}
      </div>
      )}

      {isRealTrack && (
        <div className="result-cross">
          <a
            className="result-cross-main"
            href={songlinkPageUrl(track.id)}
            target="_blank"
            rel="noreferrer"
          >
            {t('result.openElsewhere')}
          </a>
          {links.length > 0 && (
            <div className="result-cross-chips">
              {links.map((l) => (
                <a
                  key={l.key}
                  className="result-cross-chip"
                  href={l.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {l.label}
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      {party && (
        <button className="k-text-btn result-switch" onClick={party.onBackToLobby}>
          {t('party.back')}
        </button>
      )}
    </section>
  )
}
