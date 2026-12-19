import { useMemo, useRef, useState } from 'react'
import { useI18n } from '../i18n/i18n'
import { parseList, type ParsedLine } from '../spotify/convert'
import { KARAOKE_PRESETS } from '../data/karaokePresets'
import type { UserPlaylist } from '../data/userPlaylists'
import { Logo } from './Logo'
import { ChevronIcon, DiceIcon, PencilIcon, PlusIcon, ShareIcon, TrashIcon } from './icons'

interface OfflineGuestProps {
  /** Startet das Roulette mit einer fertigen Playlist. */
  onStart: (name: string, lines: ParsedLine[], key?: string) => void
  /** Neue eigene Playlist erstellen. */
  onNew: () => void
  /** Gespeicherte eigene Playlists. */
  userPlaylists: UserPlaylist[]
  onStartUser: (pl: UserPlaylist) => void
  onEditUser: (pl: UserPlaylist) => void
  onDeleteUser: (id: string) => void
  /** Playlist per Link teilen. */
  onShareUser: (pl: UserPlaylist) => void
  /** Alle eigenen Playlists als Datei sichern. */
  onExport: () => void
  /** Playlists aus einer Datei wiederherstellen. */
  onImportFile: (file: File) => void
  /** Online-Party-Server verfügbar? (steuert die „Mehrere Geräte"-Optionen) */
  partyEnabled: boolean
  /** Gerade eine Playlist für die Party auswählen? */
  partyPick: boolean
  /** Modus der laufenden Auswahl (für den Banner-Text). */
  partyPickMode: 'local' | 'online'
  onStartLocalParty: () => void
  onStartOnlineParty: () => void
  onCancelParty: () => void
  onJoinParty: () => void
  /** Online-Party wird gerade erstellt. */
  partyBusy: boolean
}

/**
 * Start-Screen: Umschalter „Allein / Party", darunter die eigenen und die
 * fertigen Playlists als schlichte Listen. Im Party-Tab wählt man erst die
 * Art der Party und dann die Playlist dafür.
 */
export function OfflineGuest({
  onStart,
  onNew,
  userPlaylists,
  onStartUser,
  onEditUser,
  onDeleteUser,
  onShareUser,
  onExport,
  onImportFile,
  partyEnabled,
  partyPick,
  partyPickMode,
  onStartLocalParty,
  onStartOnlineParty,
  onCancelParty,
  onJoinParty,
  partyBusy,
}: OfflineGuestProps) {
  const { t } = useI18n()
  const fileRef = useRef<HTMLInputElement>(null)
  const [tab, setTab] = useState<'solo' | 'party'>(partyPick ? 'party' : 'solo')
  const showLists = tab === 'solo' || partyPick

  const pickTab = (next: 'solo' | 'party') => {
    if (next === 'solo' && partyPick) onCancelParty()
    setTab(next)
  }

  return (
    <section className="stage fade-in k-screen">
      <div className="k-brand">
        <Logo className="k-logo" />
        <h1 className="k-large-title">Karaoke Roulette</h1>
      </div>

      <div className="k-seg" role="group" aria-label={t('mode.label')}>
        <button className={`k-seg-btn${tab === 'solo' ? ' is-active' : ''}`} aria-pressed={tab === 'solo'} onClick={() => pickTab('solo')}>
          {t('mode.solo')}
        </button>
        <button className={`k-seg-btn${tab === 'party' ? ' is-active' : ''}`} aria-pressed={tab === 'party'} onClick={() => pickTab('party')}>
          {t('mode.party')}
        </button>
      </div>

      {/* Party: erst die Art wählen … */}
      {tab === 'party' && !partyPick && (
        <div className="k-group">
          <div className="k-list">
            <button className="k-row k-party-option" onClick={onStartLocalParty}>
              <span className="k-row-main">
                <span className="k-row-title">{t('party.startLocal')}</span>
                <span className="k-row-sub">{t('party.localSub')}</span>
              </span>
              <ChevronIcon className="k-chevron" />
            </button>
            {partyEnabled && (
              <button className="k-row k-party-option" onClick={onStartOnlineParty}>
                <span className="k-row-main">
                  <span className="k-row-title">{t('party.startOnline')}</span>
                  <span className="k-row-sub">{t('party.onlineSub')}</span>
                </span>
                <ChevronIcon className="k-chevron" />
              </button>
            )}
            {partyEnabled && (
              <button className="k-row k-party-option" onClick={onJoinParty}>
                <span className="k-row-main">
                  <span className="k-row-title">{t('party.join')}</span>
                  <span className="k-row-sub">{t('party.joinSub')}</span>
                </span>
                <ChevronIcon className="k-chevron" />
              </button>
            )}
          </div>
          <p className="k-footnote">{t('party.intro')}</p>
        </div>
      )}

      {/* … dann die Playlist dafür */}
      {partyPick && (
        <div className="k-banner" role="status">
          <span className="k-banner-text">
            {partyBusy
              ? t('party.creating')
              : partyPickMode === 'online'
                ? t('party.pickPlaylistOnline')
                : t('party.pickPlaylist')}
          </span>
          <button className="k-text-btn" onClick={onCancelParty}>
            {t('party.cancel')}
          </button>
        </div>
      )}

      {showLists && (
        <>
          {(!partyPick || userPlaylists.length > 0) && (
          <div className="k-group">
            <div className="k-group-head">
              <h2 className="k-section">{t('offline.sectionMine')}</h2>
              {!partyPick && (
                <span className="k-group-tools">
                  {userPlaylists.length > 0 && (
                    <button className="k-text-btn" onClick={onExport}>
                      {t('offline.export')}
                    </button>
                  )}
                  <button className="k-text-btn" onClick={() => fileRef.current?.click()}>
                    {t('offline.import')}
                  </button>
                </span>
              )}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) onImportFile(f)
                e.target.value = ''
              }}
            />
            <ul className="k-list">
              {!partyPick && (
                <li>
                  <button className="k-row k-row-tint k-create" onClick={onNew}>
                    <PlusIcon className="k-row-icon" />
                    <span className="k-row-main">
                      <span className="k-row-title">{t('offline.newList')}</span>
                    </span>
                  </button>
                </li>
              )}
              {userPlaylists.map((pl) => (
                <li key={pl.id} className="k-row-wrap">
                  <button className="k-row k-playlist k-playlist-user" onClick={() => onStartUser(pl)}>
                    <span className="k-row-main">
                      <span className="k-row-title">{pl.name}</span>
                      <span className="k-row-sub">
                        {pl.songs.length} {t(pl.songs.length === 1 ? 'common.song' : 'common.songs')}
                      </span>
                    </span>
                    {partyPick && <ChevronIcon className="k-chevron" />}
                  </button>
                  {!partyPick && (
                    <span className="k-row-tools">
                      <button className="k-tool" onClick={() => onShareUser(pl)} aria-label={t('offline.share')} title={t('offline.share')}>
                        <ShareIcon className="k-tool-icon" />
                      </button>
                      <button className="k-tool" onClick={() => onEditUser(pl)} aria-label={t('offline.edit')} title={t('offline.edit')}>
                        <PencilIcon className="k-tool-icon" />
                      </button>
                      <button
                        className="k-tool"
                        onClick={() => {
                          if (window.confirm(t('offline.deleteConfirm', { name: pl.name }))) onDeleteUser(pl.id)
                        }}
                        aria-label={t('offline.delete')}
                        title={t('offline.delete')}
                      >
                        <TrashIcon className="k-tool-icon" />
                      </button>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
          )}

          <div className="k-group">
            <h2 className="k-section">{t('offline.sectionReady')}</h2>
            <ul className="k-list">
              {KARAOKE_PRESETS.map((preset) => {
                const name = t(`offline.preset.${preset.id}`)
                return (
                  <li key={preset.id}>
                    <button
                      className="k-row k-playlist"
                      onClick={() => onStart(name, parseList(preset.songs.join('\n'), false), `preset:${preset.id}`)}
                    >
                      <span className="k-row-main">
                        <span className="k-row-title">{name}</span>
                        <span className="k-row-sub">{t(`offline.desc.${preset.id}`)}</span>
                      </span>
                      <span className="k-row-value">{preset.songs.length}</span>
                      <ChevronIcon className="k-chevron" />
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        </>
      )}
    </section>
  )
}

// ── Eigene Liste erstellen / bearbeiten (Zurück über Header) ──

interface OfflineCustomProps {
  /** Zu bearbeitende Playlist (sonst: neu erstellen). */
  initial: UserPlaylist | null
  /** Speichert (neu oder aktualisiert). */
  onSave: (name: string, lines: ParsedLine[]) => void
}

export function OfflineCustom({ initial, onSave }: OfflineCustomProps) {
  const { t } = useI18n()
  const [text, setText] = useState(initial ? initial.songs.join('\n') : '')
  const [name, setName] = useState(initial ? initial.name : '')
  const [artistFirst, setArtistFirst] = useState(false)

  const parsed = useMemo(() => parseList(text, artistFirst), [text, artistFirst])

  return (
    <section className="stage fade-in conv">
      <header className="picker-header">
        <div>
          <h2 className="picker-title">
            {initial ? t('offline.editTitle') : t('offline.createTitle')}
          </h2>
          <p className="picker-subtitle">{t('offline.subtitle')}</p>
        </div>
      </header>

      <div className="conv-input">
        <div className="conv-row">
          <span className="conv-row-label">{t('offline.nameLabel')}</span>
          <input
            className="conv-name-input"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('offline.namePlaceholder')}
            aria-label={t('offline.nameLabel')}
          />
        </div>

        <p className="conv-tip">{t('offline.tip')}</p>

        <textarea
          className="conv-textarea"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t('offline.placeholder')}
          rows={10}
          spellCheck={false}
          aria-label={t('offline.custom.title')}
        />
        <p className="conv-hint">{t('convert.commaHint')}</p>

        <div className="conv-row">
          <span className="conv-row-label">{t('convert.order')}</span>
          <div className="conv-seg" role="group" aria-label={t('convert.order')}>
            <button
              className={`conv-seg-btn${!artistFirst ? ' is-active' : ''}`}
              onClick={() => setArtistFirst(false)}
              aria-pressed={!artistFirst}
            >
              {t('convert.orderTitleFirst')}
            </button>
            <button
              className={`conv-seg-btn${artistFirst ? ' is-active' : ''}`}
              onClick={() => setArtistFirst(true)}
              aria-pressed={artistFirst}
            >
              {t('convert.orderArtistFirst')}
            </button>
          </div>
        </div>

        <div className="conv-actions">
          <span className="conv-parsed">
            {parsed.length > 0 ? t('convert.parsedCount', { n: parsed.length }) : ' '}
          </span>
          <button
            className="btn btn-primary btn-spin glow-strong"
            disabled={parsed.length === 0}
            onClick={() => onSave(name.trim() || t('offline.defaultName'), parsed)}
          >
            <DiceIcon className="btn-icon" />
            {initial ? t('offline.saveBtn') : t('offline.createBtn')}
          </button>
        </div>
      </div>
    </section>
  )
}
