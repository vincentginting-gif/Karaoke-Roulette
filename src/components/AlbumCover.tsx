import { useState } from 'react'

interface AlbumCoverProps {
  url: string | null
  alt: string
  className?: string
  /** Rein dekorativ (Titel steht daneben) – für Screenreader ausblenden. */
  decorative?: boolean
}

/**
 * Album-Cover mit Fallback. Behandelt „kein Cover" (url === null) und
 * kaputte Bild-URLs einheitlich. Ein späteres, gültiges Cover für dasselbe
 * Element wird wieder angezeigt (der Fehlerzustand hängt an der URL).
 */
export function AlbumCover({ url, alt, className, decorative }: AlbumCoverProps) {
  // Alt-Platzhalter "quad:..." werden wie „kein Cover" behandelt.
  const src = url && url.startsWith('quad:') ? null : url
  const [brokenSrc, setBrokenSrc] = useState<string | null>(null)

  if (!src || brokenSrc === src) {
    return (
      <div
        className={`cover cover-fallback ${className ?? ''}`}
        {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': alt })}
      >
        <span className="cover-initial" aria-hidden="true">
          {(alt.trim()[0] || '♪').toUpperCase()}
        </span>
      </div>
    )
  }
  return (
    <img
      className={`cover ${className ?? ''}`}
      src={src}
      alt={decorative ? '' : alt}
      loading="lazy"
      decoding="async"
      draggable={false}
      onError={() => setBrokenSrc(src)}
    />
  )
}
