import type { Playlist, Track } from '../spotify/types'
import { useI18n } from '../i18n/i18n'
import { AlbumCover } from './AlbumCover'
import { RarityLegend } from './RarityLegend'

interface HomeProps {
  playlist: Playlist
  /** Ein paar Songs aus dem Pool für das ruhende Rad. */
  preview: Track[]
  onSpin: () => void
  onManageSongs: () => void
  onReset: () => void
  remaining: number
  total: number
}

/**
 * Spin-Screen: Playlist-Titel, das (ruhende) Rad und unten der Spin-Knopf.
 * Beim Drehen bleibt der Aufbau gleich – das Rad läuft an Ort und Stelle.
 */
export function Home({ playlist, preview, onSpin, onManageSongs, onReset, remaining, total }: HomeProps) {
  const { t } = useI18n()
  const drawn = total - remaining
  return (
    <section className="stage fade-in k-screen k-spin">
      <div className="k-head">
        <h1 className="k-title">{playlist.name}</h1>
        <p className="k-sub">
          {total > 0 &&
            t('home.remaining', {
              remaining,
              total,
              songs: t(total === 1 ? 'common.song' : 'common.songs'),
            })}
        </p>
        <div className="k-links">
          <button className="k-text-btn" onClick={onManageSongs}>
            {t('home.manageShort')}
          </button>
          {drawn > 0 && (
            <button className="k-text-btn" onClick={onReset}>
              {t('home.reset', { n: drawn })}
            </button>
          )}
        </div>
      </div>

      <div className="k-reel-area">
        <div className="roulette-viewport k-reel-idle" aria-hidden="true">
          <div className="roulette-marker" />
          <div className="roulette-fade roulette-fade-left" />
          <div className="roulette-fade roulette-fade-right" />
          <div className="roulette-track">
            {preview.map((track, i) => (
              <article className="song-card" data-rarity="none" key={`${track.id}-${i}`}>
                <div className="song-card-slab">
                  <AlbumCover url={track.coverUrl} alt={track.title} className="song-card-cover" decorative />
                </div>
                <div className="song-card-info">
                  <span className="song-card-title">{track.title}</span>
                  <span className="song-card-artist">{track.artist}</span>
                </div>
              </article>
            ))}
          </div>
        </div>
        <RarityLegend />
      </div>

      <button className="btn btn-primary btn-spin k-cta" onClick={onSpin}>
        {t('home.spin')}
      </button>
    </section>
  )
}
