// ─────────────────────────────────────────────────────────────
//  Übersetzungen (Deutsch / English / 한국어)
//  Flache Schlüssel; {platzhalter} werden von t() ersetzt.
// ─────────────────────────────────────────────────────────────

export type Lang = 'de' | 'en' | 'ko'

export const LANGS: { code: Lang; label: string; abbr: string; flag: string }[] = [
  { code: 'de', label: 'Deutsch', abbr: 'De', flag: '🇩🇪' },
  { code: 'en', label: 'English', abbr: 'En', flag: '🇬🇧' },
  { code: 'ko', label: '한국어', abbr: 'Ko', flag: '🇰🇷' },
]

type Entry = Record<Lang, string>

export const translations: Record<string, Entry> = {
  // ── Allgemein ──
  'brand.subtitle': {
    de: 'Lass den Zufall entscheiden, was du heute singst.',
    en: 'Let chance decide what you sing today.',
    ko: '오늘 부를 노래를 운에 맡겨보세요.',
  },
  'common.back': { de: 'Zurück', en: 'Back', ko: '뒤로' },
  'common.toPlaylists': { de: 'Zu Playlists', en: 'To playlists', ko: '플레이리스트로' },
  'common.loading': { de: 'Lädt…', en: 'Loading…', ko: '불러오는 중…' },
  'common.add': { de: 'Hinzufügen', en: 'Add', ko: '추가' },
  'common.song': { de: 'Song', en: 'song', ko: '곡' },
  // ── Fehlermeldungen Spotify-Anbindung / Anmeldung ──
  'err.spNotConnected': { de: 'Nicht mit Spotify verbunden.', en: 'Not connected to Spotify.', ko: 'Spotify에 연결되어 있지 않아요.' },
  'err.spNetwork': {
    de: 'Netzwerkfehler bei der Verbindung zu Spotify.',
    en: 'Network error while connecting to Spotify.',
    ko: 'Spotify 연결 중 네트워크 오류가 발생했어요.',
  },
  'err.spSession': {
    de: 'Sitzung abgelaufen. Bitte erneut mit Spotify verbinden.',
    en: 'Session expired. Please connect to Spotify again.',
    ko: '세션이 만료됐어요. Spotify에 다시 연결해 주세요.',
  },
  'err.spForbidden': { de: 'Zugriff von Spotify verweigert (403).', en: 'Spotify denied access (403).', ko: 'Spotify가 접근을 거부했어요 (403).' },
  'err.spNotFound': { de: 'Bei Spotify nicht gefunden (404).', en: 'Not found on Spotify (404).', ko: 'Spotify에서 찾을 수 없어요 (404).' },
  'err.spTooMany': {
    de: 'Zu viele Anfragen an Spotify. Bitte kurz warten und erneut versuchen.',
    en: 'Too many requests to Spotify. Please wait a moment and try again.',
    ko: 'Spotify 요청이 너무 많아요. 잠시 후 다시 시도해 주세요.',
  },
  'err.spFailed': {
    de: 'Spotify-Anfrage fehlgeschlagen (Status {status}).',
    en: 'Spotify request failed (status {status}).',
    ko: 'Spotify 요청 실패 (상태 {status}).',
  },
  'err.spWriteFailed': {
    de: 'Spotify-Schreibanfrage fehlgeschlagen (Status {status}).',
    en: 'Spotify write request failed (status {status}).',
    ko: 'Spotify 쓰기 요청 실패 (상태 {status}).',
  },
  'err.spWriteBlocked': {
    de: 'Spotify verweigert den Schreibzugriff (403). Das ist eine Plattform-Regel, kein Berechtigungsfehler: Apps im „Development Mode“ dürfen seit Ende 2024 KEINE Playlists mehr anlegen oder ändern – unabhängig von den Scopes. Voller Schreibzugriff bräuchte den „Extended Quota Mode“, den Spotify nur noch an Firmen vergibt. Nutze stattdessen „Direkt hier rollen“ – die konvertierten Songs kannst du sofort im Roulette verwenden, ganz ohne Playlist-Erstellung.',
    en: 'Spotify refuses write access (403). This is a platform rule, not a permissions error: since late 2024, apps in “Development Mode” can no longer create or change playlists, whatever the scopes. Full write access would need “Extended Quota Mode”, which Spotify only grants to companies. Use “Spin right here” instead – the converted songs work in the roulette straight away, no playlist needed.',
    ko: 'Spotify가 쓰기 접근을 거부했어요 (403). 권한 오류가 아니라 플랫폼 규칙이에요: 2024년 말부터 “Development Mode” 앱은 범위와 상관없이 플레이리스트를 만들거나 바꿀 수 없어요. 전체 쓰기 권한은 기업에만 주어지는 “Extended Quota Mode”가 필요해요. 대신 “여기서 바로 돌리기”를 쓰세요 – 변환된 노래를 플레이리스트 없이 바로 룰렛에 쓸 수 있어요.',
  },
  'err.spMinPopularity': {
    de: 'Für „{genre}“ gibt es Treffer, aber keine mit Beliebtheit ≥ {min}. Zieh den Beliebtheits-Regler weiter nach unten.',
    en: 'There are results for “{genre}”, but none with popularity ≥ {min}. Move the popularity slider further down.',
    ko: '“{genre}” 결과는 있지만 인기도 ≥ {min}인 곡은 없어요. 인기도 슬라이더를 더 낮춰 보세요.',
  },
  'err.spNoCatalog': {
    de: 'Spotify liefert für diese App keine Katalog-Suchergebnisse. Das ist eine Einschränkung des Development Mode – der Entdecken-Modus benötigt „Extended Quota Mode“ (im Spotify-Dashboard beantragbar). Playlists funktionieren weiter.',
    en: 'Spotify returns no catalog search results for this app. That’s a Development Mode limitation – discover mode needs “Extended Quota Mode” (requestable in the Spotify dashboard). Playlists keep working.',
    ko: 'Spotify가 이 앱에 카탈로그 검색 결과를 주지 않아요. Development Mode의 제한이에요 – 탐색 모드는 “Extended Quota Mode”(Spotify 대시보드에서 신청)가 필요해요. 플레이리스트는 계속 작동해요.',
  },
  'err.spNeedEntry': { de: 'Bitte mindestens einen Eintrag angeben.', en: 'Please enter at least one item.', ko: '최소 한 개를 입력해 주세요.' },
  'err.spTheseArtists': { de: 'diese Artists', en: 'these artists', ko: '이 아티스트들' },
  'err.spTheseAlbums': { de: 'diese Alben', en: 'these albums', ko: '이 앨범들' },
  'err.spArtistNone': {
    de: 'Für {who} wurden keine Songs gefunden. Prüfe die Schreibweise. Hinweis: Der Artist-Modus nutzt die Spotify-Katalog-Suche – im Development Mode kann diese eingeschränkt sein (dann hilft „Extended Quota Mode“ im Dashboard).',
    en: 'No songs found for {who}. Check the spelling. Note: artist mode uses Spotify’s catalog search, which can be restricted in Development Mode (“Extended Quota Mode” in the dashboard helps).',
    ko: '{who}의 노래를 찾지 못했어요. 철자를 확인하세요. 참고: 아티스트 모드는 Spotify 카탈로그 검색을 쓰며 Development Mode에서는 제한될 수 있어요 (대시보드의 “Extended Quota Mode”가 도움이 돼요).',
  },
  'err.spAlbumNone': {
    de: 'Für {who} wurden keine Songs gefunden. Prüfe die Schreibweise (Tipp: „Album – Artist“ hilft bei häufigen Titeln). Der Album-Modus nutzt die Spotify-Katalog-Suche und kann im Development Mode eingeschränkt sein.',
    en: 'No songs found for {who}. Check the spelling (tip: “Album – Artist” helps with common titles). Album mode uses Spotify’s catalog search and can be restricted in Development Mode.',
    ko: '{who}의 노래를 찾지 못했어요. 철자를 확인하세요 (팁: 흔한 제목은 “앨범 – 아티스트”가 도움이 돼요). 앨범 모드는 Spotify 카탈로그 검색을 쓰며 Development Mode에서는 제한될 수 있어요.',
  },
  'err.spNotOwner': {
    de: '»{name}« gehört nicht deinem Konto. Seit der Spotify-Migration (Feb. 2026) lassen sich nur noch Playlists laden, die du selbst erstellt hast (oder bei denen du Mitbearbeiter bist). Bitte wähle eine eigene Playlist.',
    en: '“{name}” doesn’t belong to your account. Since Spotify’s migration (Feb 2026), only playlists you created (or collaborate on) can be loaded. Please pick one of your own playlists.',
    ko: '“{name}”은(는) 내 계정의 플레이리스트가 아니에요. Spotify 이전(2026년 2월) 이후로 직접 만들었거나 공동 편집 중인 플레이리스트만 불러올 수 있어요. 내 플레이리스트를 골라 주세요.',
  },
  'err.spLoadFailed': {
    de: '»{name}« konnte nicht geladen werden ({status}). Falls das bei allen eigenen Playlists passiert: Ist dein Account im Spotify-Dashboard unter „User Management“ hinzugefügt? Danach „Spotify trennen“ und neu verbinden.',
    en: '“{name}” couldn’t be loaded ({status}). If this happens with all your playlists: is your account added under “User Management” in the Spotify dashboard? Then disconnect Spotify and connect again.',
    ko: '“{name}”을(를) 불러오지 못했어요 ({status}). 모든 플레이리스트에서 그렇다면: Spotify 대시보드의 “User Management”에 계정이 추가돼 있나요? 그런 다음 Spotify 연결을 끊고 다시 연결하세요.',
  },
  'err.authNoClientId': {
    de: 'Keine Spotify Client-ID konfiguriert. Bitte VITE_SPOTIFY_CLIENT_ID in der .env setzen.',
    en: 'No Spotify client ID configured. Please set VITE_SPOTIFY_CLIENT_ID in .env.',
    ko: 'Spotify 클라이언트 ID가 설정되지 않았어요. .env에 VITE_SPOTIFY_CLIENT_ID를 설정하세요.',
  },
  'err.authCancelled': {
    de: 'Spotify-Anmeldung abgebrochen oder fehlgeschlagen ({error}).',
    en: 'Spotify sign-in was cancelled or failed ({error}).',
    ko: 'Spotify 로그인이 취소되었거나 실패했어요 ({error}).',
  },
  'err.authNoCode': { de: 'Kein Autorisierungs-Code von Spotify erhalten.', en: 'No authorization code received from Spotify.', ko: 'Spotify에서 인증 코드를 받지 못했어요.' },
  'err.authNoVerifier': {
    de: 'Anmeldedaten fehlen. Bitte den Login erneut starten.',
    en: 'Sign-in data is missing. Please start the login again.',
    ko: '로그인 정보가 없어요. 다시 로그인해 주세요.',
  },
  'err.authNetwork': {
    de: 'Netzwerkfehler beim Anmelden. Bitte Verbindung prüfen.',
    en: 'Network error while signing in. Please check your connection.',
    ko: '로그인 중 네트워크 오류가 발생했어요. 연결을 확인하세요.',
  },
  'err.authExchange': {
    de: 'Token-Austausch mit Spotify fehlgeschlagen{hint}',
    en: 'Token exchange with Spotify failed{hint}',
    ko: 'Spotify 토큰 교환에 실패했어요{hint}',
  },
  'err.authHintGrant': {
    de: ' (Code bereits benutzt oder abgelaufen – bitte Login einfach erneut starten.)',
    en: ' (code already used or expired – just start the login again.)',
    ko: ' (코드가 이미 사용됐거나 만료됐어요 – 다시 로그인하세요.)',
  },
  'err.authHintRedirect': {
    de: ' (Redirect-URI stimmt nicht mit dem Spotify-Dashboard überein – die Callback-Adresse muss dort exakt eingetragen sein.)',
    en: ' (redirect URI doesn’t match the Spotify dashboard – the callback address must be entered there exactly.)',
    ko: ' (리디렉션 URI가 Spotify 대시보드와 일치하지 않아요 – 콜백 주소를 정확히 입력해야 해요.)',
  },
  'err.authHintClient': {
    de: ' (Client-ID falsch – VITE_SPOTIFY_CLIENT_ID prüfen.)',
    en: ' (wrong client ID – check VITE_SPOTIFY_CLIENT_ID.)',
    ko: ' (클라이언트 ID가 틀려요 – VITE_SPOTIFY_CLIENT_ID를 확인하세요.)',
  },
  'err.authRefreshNetwork': {
    de: 'Netzwerkfehler beim Erneuern der Sitzung.',
    en: 'Network error while renewing the session.',
    ko: '세션 갱신 중 네트워크 오류가 발생했어요.',
  },
  'err.authFailed': { de: 'Anmeldung fehlgeschlagen.', en: 'Sign-in failed.', ko: '로그인에 실패했어요.' },
  'err.unexpected': { de: 'Ein unerwarteter Fehler ist aufgetreten.', en: 'An unexpected error occurred.', ko: '예기치 못한 오류가 발생했어요.' },
  'err.guestUnavailable': { de: 'Gast-Playlist ist nicht verfügbar.', en: 'The guest playlist isn’t available.', ko: '게스트 플레이리스트를 사용할 수 없어요.' },
  'owner.catalog': { de: 'Spotify-Katalog', en: 'Spotify catalog', ko: 'Spotify 카탈로그' },
  'owner.converted': { de: 'Konvertiert', en: 'Converted', ko: '변환됨' },
  'owner.guest': { de: 'Gast', en: 'Guest', ko: '게스트' },
  'source.artistsN': { de: '{n} Artists', en: '{n} artists', ko: '아티스트 {n}명' },
  'source.albumsN': { de: '{n} Alben', en: '{n} albums', ko: '앨범 {n}개' },
  'convert.defaultName': { de: 'Konvertierte Songs', en: 'Converted songs', ko: '변환된 노래' },
  'common.dismiss': { de: 'Meldung schließen', en: 'Dismiss message', ko: '알림 닫기' },
  'common.songs': { de: 'Songs', en: 'songs', ko: '곡' },

  // ── Homepage / Welcome ──
  'welcome.intro': {
    de: 'Wähle eine fertige Karaoke-Playlist, lass das Roulette drehen – und der Zufall entscheidet, wer als Nächstes was singt. Ganz ohne Anmeldung, sofort loslegen.',
    en: 'Pick a ready-made karaoke playlist, let the roulette spin – and chance decides who sings what next. No sign-up, start right away.',
    ko: '준비된 카라오케 플레이리스트를 고르고 룰렛을 돌리세요 – 다음에 누가 무엇을 부를지 운이 정해줍니다. 가입 없이 바로 시작.',
  },
  'welcome.how': { de: "So funktioniert's", en: 'How it works', ko: '이용 방법' },
  'welcome.step1': {
    de: 'Eine fertige Karaoke-Playlist wählen – oder eigene Songs eintippen.',
    en: 'Pick a ready-made karaoke playlist – or type your own songs.',
    ko: '준비된 카라오케 플레이리스트를 고르거나 직접 노래를 입력하세요.',
  },
  'welcome.step2': {
    de: 'Auf „Spin“ tippen – das Roulette dreht und bleibt auf einem zufälligen Song stehen.',
    en: 'Tap “Spin” – the roulette spins and lands on a random song.',
    ko: '“Spin”을 누르면 룰렛이 돌아 무작위 노래에서 멈춥니다.',
  },
  'welcome.step3': {
    de: 'Song öffnen und lossingen. 🎤',
    en: 'Open the song and start singing. 🎤',
    ko: '노래를 열고 노래를 시작하세요. 🎤',
  },
  'welcome.start': { de: 'Playlist wählen', en: 'Choose playlist', ko: '플레이리스트 선택' },
  'welcome.offlineStart': { de: 'Sofort loslegen', en: 'Start now', ko: '바로 시작' },
  'welcome.spotifyOptional': {
    de: 'Ich habe Spotify (optional)',
    en: 'I have Spotify (optional)',
    ko: 'Spotify 있음 (선택)',
  },
  'welcome.guest': {
    de: 'Gast-Playlist starten',
    en: 'Start guest playlist',
    ko: '게스트 플레이리스트 시작',
  },

  // ── Verbinden ──

  // ── Einrichtung fehlt ──

  // ── Startseite ──
  'home.spin': { de: 'Spin', en: 'Spin', ko: 'Spin' },
  'home.playlist': { de: 'Playlist', en: 'Playlist', ko: '플레이리스트' },
  'home.manage': { de: 'verwalten', en: 'manage', ko: '관리' },
  'home.managePlaylist': { de: 'Playlist verwalten', en: 'Manage playlist', ko: '플레이리스트 관리' },
  'home.remaining': {
    de: 'Noch {remaining} von {total} {songs} ungezogen',
    en: '{remaining} of {total} {songs} still undrawn',
    ko: '{total}곡 중 {remaining}곡 아직 안 뽑음',
  },
  'home.reset': {
    de: 'Gezogene zurücksetzen ({n})',
    en: 'Reset drawn ({n})',
    ko: '뽑은 노래 초기화 ({n})',
  },

  // ── Playlist-Picker ──
  'picker.title': {
    de: 'Wähle deine Karaoke-Playlist',
    en: 'Choose your karaoke playlist',
    ko: '노래방 플레이리스트를 선택하세요',
  },
  'picker.subtitle': {
    de: 'Aus dieser Playlist wird gezogen.',
    en: 'Songs are drawn from this playlist.',
    ko: '이 플레이리스트에서 노래를 뽑습니다.',
  },
  'picker.genre.title': { de: 'Nach Genre entdecken', en: 'Discover by genre', ko: '장르로 찾기' },
  'picker.genre.hint': {
    de: 'Songs aus ganz Spotify – nach Genre',
    en: 'Songs from all of Spotify – by genre',
    ko: 'Spotify 전체에서 – 장르별',
  },
  'picker.artist.title': { de: 'Nach Artist', en: 'By artist', ko: '아티스트로' },
  'picker.artist.hint': {
    de: 'Zufällige Songs bestimmter Artists',
    en: 'Random songs by specific artists',
    ko: '특정 아티스트의 랜덤 노래',
  },
  'picker.album.title': { de: 'Nach Album', en: 'By album', ko: '앨범으로' },
  'picker.album.hint': {
    de: 'Zufällige Songs aus bestimmten Alben',
    en: 'Random songs from specific albums',
    ko: '특정 앨범의 랜덤 노래',
  },
  'picker.convert.title': { de: 'Playlist konvertieren', en: 'Convert playlist', ko: '플레이리스트 변환' },
  'picker.convert.hint': {
    de: 'Songliste von Melon, YouTube Music & Co. → Spotify',
    en: 'Song list from Melon, YouTube Music & co. → Spotify',
    ko: 'Melon·YouTube Music 등의 목록 → Spotify',
  },
  'picker.import.title': { de: 'Datei importieren', en: 'Import file', ko: '파일 가져오기' },
  'picker.import.hint': {
    de: 'Gespeicherte Songliste (JSON) laden und direkt rollen',
    en: 'Load a saved song list (JSON) and roll right away',
    ko: '저장된 노래 목록(JSON)을 불러와 바로 돌리기',
  },

  // ── Playlist-Konverter ──
  'convert.title': { de: 'Playlist konvertieren', en: 'Convert playlist', ko: '플레이리스트 변환' },
  'convert.subtitle': {
    de: 'Songliste von Melon, YouTube Music & Co. nach Spotify übertragen.',
    en: 'Move a song list from Melon, YouTube Music & co. to Spotify.',
    ko: 'Melon, YouTube Music 등의 노래 목록을 Spotify로 옮기세요.',
  },
  'convert.placeholder': {
    de: 'Dynamite – BTS\nBlinding Lights – The Weeknd\nBruno Mars – Marry You, Adele – Hello\n…',
    en: 'Dynamite – BTS\nBlinding Lights – The Weeknd\nBruno Mars – Marry You, Adele – Hello\n…',
    ko: 'Dynamite – BTS\nBlinding Lights – The Weeknd\nBruno Mars – Marry You, Adele – Hello\n…',
  },
  'convert.commaHint': {
    de: 'Mehrere Songs in einer Zeile gehen auch – mit Komma getrennt, z. B. „Bruno Mars – Marry You, Adele – Hello“.',
    en: 'Several songs on one line work too – separated by commas, e.g. “Bruno Mars – Marry You, Adele – Hello”.',
    ko: '한 줄에 여러 곡도 됩니다 – 쉼표로 구분, 예: “Bruno Mars – Marry You, Adele – Hello”.',
  },
  'convert.import': { de: 'Aus Datei importieren', en: 'Import from file', ko: '파일에서 가져오기' },
  'convert.importIntro': {
    de: 'Schon mal konvertiert und als Datei gespeichert?',
    en: 'Converted and saved as a file before?',
    ko: '전에 변환해서 파일로 저장했나요?',
  },
  'convert.importFailed': {
    de: 'Die Datei konnte nicht gelesen werden. Erwartet wird eine gespeicherte „guest-playlist.json“.',
    en: 'Could not read the file. A saved “guest-playlist.json” is expected.',
    ko: '파일을 읽을 수 없습니다. 저장된 “guest-playlist.json”이 필요합니다.',
  },

  // ── Offline-Gäste-Modus (kein Spotify) ──
  'picker.offline.title': { de: 'Ohne Spotify', en: 'Without Spotify', ko: 'Spotify 없이' },
  'picker.offline.hint': {
    de: 'Fertige Karaoke-Playlists oder eigene Songs – ohne Login',
    en: 'Ready-made karaoke playlists or your own songs – no login',
    ko: '준비된 카라오케 플레이리스트 또는 직접 입력 – 로그인 없이',
  },
  'offline.title': { de: 'Ohne Spotify spielen', en: 'Play without Spotify', ko: 'Spotify 없이 플레이' },
  'offline.subtitle': {
    de: 'Songs & Interpreten eintippen und sofort spinnen – kein Login nötig.',
    en: 'Type songs & artists and spin right away – no login needed.',
    ko: '노래와 아티스트를 입력하고 바로 돌리세요 – 로그인 필요 없음.',
  },
  'offline.tip': {
    de: 'Eine Zeile pro Song, z. B. „Marry You – Bruno Mars“. Die Album-Cover werden automatisch geladen (bis dahin ein Platzhalter).',
    en: 'One song per line, e.g. “Marry You – Bruno Mars”. Album covers load automatically (a placeholder shows until then).',
    ko: '한 줄에 한 곡, 예: “Marry You – Bruno Mars”. 앨범 커버는 자동으로 불러옵니다 (그전까지는 임시 이미지).',
  },
  'offline.placeholder': {
    de: 'Marry You – Bruno Mars\nRisk It All – Bruno Mars\nHello – Adele\n…',
    en: 'Marry You – Bruno Mars\nRisk It All – Bruno Mars\nHello – Adele\n…',
    ko: 'Marry You – Bruno Mars\nRisk It All – Bruno Mars\nHello – Adele\n…',
  },
  'offline.nameLabel': { de: 'Name der Playlist', en: 'Playlist name', ko: '플레이리스트 이름' },
  'offline.namePlaceholder': { de: 'Karaoke-Party', en: 'Karaoke party', ko: '노래방 파티' },
  'offline.defaultName': { de: 'Karaoke-Party', en: 'Karaoke party', ko: '노래방 파티' },
  'offline.loadingCovers': { de: 'Cover werden geladen…', en: 'Loading covers…', ko: '커버 불러오는 중…' },
  'offline.skipCovers': { de: 'Trotzdem spinnen', en: 'Spin anyway', ko: '그냥 돌리기' },
  'offline.preset.top100': { de: 'Top 100 International', en: 'Top 100 International', ko: '인기 100 인터내셔널' },
  'offline.preset.de': { de: 'Deutsche Hits', en: 'German Hits', ko: '독일 히트' },
  'offline.preset.kpop': { de: 'K-Pop', en: 'K-Pop', ko: 'K-팝' },
  'offline.preset.disney': { de: 'Disney', en: 'Disney', ko: '디즈니' },
  'offline.preset.retro': { de: '90er & 2000er', en: '90s & 2000s', ko: '90·2000년대' },
  'offline.preset.latino': { de: 'Latino', en: 'Latino', ko: '라티노' },
  'offline.custom.title': { de: 'Eigene Liste erstellen', en: 'Create your own list', ko: '직접 목록 만들기' },
  'offline.custom.hint': { de: 'Songs & Interpreten selbst eintippen', en: 'Type your own songs & artists', ko: '노래와 아티스트를 직접 입력' },
  'offline.pickHint': {
    de: 'Such dir eine Playlist aus und leg los – ganz gemütlich, ohne Anmeldung.',
    en: 'Pick a playlist and get going – nice and easy, no sign-up.',
    ko: '플레이리스트를 골라 편하게 시작하세요 – 가입 없이.',
  },
  'offline.sectionReady': { de: 'Fertige Playlists', en: 'Ready-made playlists', ko: '준비된 플레이리스트' },
  'offline.sectionMine': { de: 'Meine Playlists', en: 'My playlists', ko: '내 플레이리스트' },
  'offline.newList': { de: 'Neue Playlist', en: 'New playlist', ko: '새 플레이리스트' },
  'offline.createTitle': { de: 'Playlist erstellen', en: 'Create playlist', ko: '플레이리스트 만들기' },
  'offline.editTitle': { de: 'Playlist bearbeiten', en: 'Edit playlist', ko: '플레이리스트 편집' },
  'offline.createBtn': { de: 'Playlist erstellen', en: 'Create playlist', ko: '플레이리스트 만들기' },
  'offline.saveBtn': { de: 'Speichern', en: 'Save', ko: '저장' },
  'offline.edit': { de: 'Bearbeiten', en: 'Edit', ko: '편집' },
  'offline.delete': { de: 'Löschen', en: 'Delete', ko: '삭제' },
  'offline.share': { de: 'Teilen', en: 'Share', ko: '공유' },
  'offline.export': { de: 'Sichern', en: 'Back up', ko: '백업' },
  'offline.import': { de: 'Laden', en: 'Restore', ko: '복원' },
  'offline.shareCopied': {
    de: '🔗 Link kopiert – auf jedem Gerät öffnen oder weitergeben.',
    en: '🔗 Link copied – open it on any device or share it.',
    ko: '🔗 링크 복사됨 – 다른 기기에서 열거나 공유하세요.',
  },
  'offline.shareCopy': { de: 'Link kopieren:', en: 'Copy link:', ko: '링크 복사:' },
  'offline.importedOne': {
    de: '✅ „{name}“ hinzugefügt.',
    en: '✅ Added “{name}”.',
    ko: '✅ “{name}” 추가됨.',
  },
  'offline.importHave': {
    de: 'Diese Playlist hast du schon.',
    en: 'You already have this playlist.',
    ko: '이미 가지고 있는 플레이리스트입니다.',
  },
  'offline.importAdded': {
    de: '✅ {n} Playlist(s) hinzugefügt.',
    en: '✅ Added {n} playlist(s).',
    ko: '✅ {n}개 플레이리스트 추가됨.',
  },
  'offline.importNone': {
    de: 'Nichts Neues zum Importieren gefunden.',
    en: 'Nothing new to import.',
    ko: '가져올 새 항목이 없습니다.',
  },
  'offline.importError': {
    de: 'Das ist keine gültige Playlist-Sicherung (.json von „Sichern").',
    en: 'That’s not a valid playlist backup (.json from “Back up”).',
    ko: '올바른 플레이리스트 백업 파일(“백업”의 .json)이 아니에요.',
  },
  'offline.shareBroken': {
    de: 'Der geteilte Link ist unvollständig oder beschädigt.',
    en: 'The shared link is incomplete or damaged.',
    ko: '공유 링크가 불완전하거나 손상되었어요.',
  },
  'offline.saveFailed': {
    de: 'Speichern im Browser nicht möglich (Speicher voll oder privates Fenster).',
    en: 'Couldn’t save in this browser (storage full or private window).',
    ko: '이 브라우저에 저장할 수 없어요 (저장 공간 부족 또는 비공개 창).',
  },
  'offline.deleteConfirm': {
    de: 'Playlist „{name}“ wirklich löschen?',
    en: 'Really delete the playlist “{name}”?',
    ko: '플레이리스트 “{name}”을(를) 삭제할까요?',
  },
  'offline.desc.top100': { de: 'Die größten Karaoke-Hits weltweit', en: 'The biggest karaoke hits worldwide', ko: '전 세계 최고의 카라오케 히트곡' },
  'offline.desc.de': { de: 'NDW, Schlager & Deutschrock zum Mitgrölen', en: 'German pop, Schlager & rock singalongs', ko: '독일 팝·슐라거·록 떼창곡' },
  'offline.desc.kpop': { de: 'BTS, BLACKPINK, NewJeans & mehr', en: 'BTS, BLACKPINK, NewJeans & more', ko: 'BTS, BLACKPINK, NewJeans 등' },
  'offline.desc.disney': { de: 'Zum Mitsingen für Groß & Klein', en: 'Singalongs for young & old', ko: '남녀노소 함께 부르는 노래' },
  'offline.desc.retro': { de: 'Nostalgie pur zum Mitsingen', en: 'Pure nostalgia to sing along', ko: '추억의 떼창곡' },
  'offline.desc.latino': { de: 'Reggaeton & Latin-Pop zum Tanzen', en: 'Reggaeton & Latin pop to dance to', ko: '춤추는 레게톤·라틴 팝' },

  // ── Party-Modus (live, mehrere Geräte) ──
  'party.barTitle': { de: 'Party-Modus – reihum singen', en: 'Party mode – take turns singing', ko: '파티 모드 – 돌아가며 노래' },
  'party.startLocal': { de: 'Party auf diesem Gerät', en: 'Party on this device', ko: '이 기기에서 파티' },
  'party.startOnline': { de: 'Mehrere Geräte', en: 'Multiple devices', ko: '여러 기기' },
  'party.join': { de: 'Beitreten', en: 'Join', ko: '참가' },
  'party.localTag': { de: 'Party auf einem Gerät', en: 'Party on one device', ko: '한 기기 파티' },
  'party.localHint': { de: 'Handy herumreichen 🎤', en: 'Pass the phone around 🎤', ko: '휴대폰을 돌려가며 🎤' },
  'party.back': { de: 'Zur Party', en: 'Back to party', ko: '파티로' },
  'party.pickPlaylist': { de: 'Wähle eine Playlist für die Party (dieses Gerät)', en: 'Pick a playlist for the party (this device)', ko: '파티에 쓸 플레이리스트를 고르세요 (이 기기)' },
  'party.pickPlaylistOnline': { de: 'Wähle eine Playlist für die Online-Party', en: 'Pick a playlist for the online party', ko: '온라인 파티에 쓸 플레이리스트를 고르세요' },
  'party.cancel': { de: 'Abbrechen', en: 'Cancel', ko: '취소' },
  'party.code': { de: 'Raum-Code', en: 'Room code', ko: '방 코드' },
  'party.copyLink': { de: 'Link kopieren', en: 'Copy link', ko: '링크 복사' },
  'party.linkCopied': {
    de: '🔗 Einladungs-Link kopiert – an die Party-Gäste schicken.',
    en: '🔗 Invite link copied – send it to your party guests.',
    ko: '🔗 초대 링크 복사됨 – 파티 참가자에게 보내세요.',
  },
  'party.turn': { de: 'Jetzt dran', en: 'Now up', ko: '지금 차례' },
  'party.needNames': { de: 'Trag Namen ein, dann geht’s los.', en: 'Add some names to get started.', ko: '이름을 입력하면 시작할 수 있어요.' },
  'party.spin': { de: 'Spin!', en: 'Spin!', ko: '돌리기!' },
  'party.waitTurn': { de: '{name} ist dran …', en: '{name} is up …', ko: '{name} 차례 …' },
  'party.players': { de: 'Mitspieler', en: 'Players', ko: '참가자' },
  'party.addName': { de: 'Name hinzufügen', en: 'Add name', ko: '이름 추가' },
  'party.namePlaceholder': { de: 'Name eintippen …', en: 'Type a name …', ko: '이름 입력 …' },
  'party.addHint': {
    de: 'Kein eigenes Handy? Einfach hier mehrere Namen eintragen.',
    en: 'No phone of their own? Just add several names here.',
    ko: '휴대폰이 없나요? 여기에 여러 이름을 입력하세요.',
  },
  'party.songs': { de: 'Songs', en: 'Songs', ko: '노래' },
  'party.addSong': { de: 'Song hinzufügen', en: 'Add song', ko: '노래 추가' },
  'party.songPlaceholder': { de: 'Titel – Interpret …', en: 'Title – Artist …', ko: '제목 – 아티스트 …' },
  'party.nextTurn': { de: 'Als Nächstes singt', en: 'Up next', ko: '다음 차례' },
  'party.again': { de: 'Nochmal', en: 'Again', ko: '다시' },
  'party.order': { de: 'Reihenfolge', en: 'Order', ko: '순서' },
  'party.orderManual': { de: 'Der Reihe nach', en: 'In order', ko: '순서대로' },
  'party.orderRandom': { de: 'Zufällig', en: 'Random', ko: '무작위' },
  'party.noRepeat': { de: 'Schon gesungene Lieder sperren', en: 'Lock already-sung songs', ko: '이미 부른 곡 잠그기' },
  'party.leave': { de: 'Party verlassen', en: 'Leave party', ko: '파티 나가기' },
  'party.joinTitle': { de: 'Party beitreten', en: 'Join a party', ko: '파티 참가' },
  'party.joinHint': { de: 'Gib den Raum-Code ein, den du bekommen hast.', en: 'Enter the room code you were given.', ko: '받은 방 코드를 입력하세요.' },
  'party.joinBtn': { de: 'Beitreten', en: 'Join', ko: '참가' },
  'party.sings': { de: '🎤 {name} singt', en: '🎤 {name} sings', ko: '🎤 {name} 노래' },
  'party.singerUp': { de: '{name} ist dran!', en: '{name} is up!', ko: '{name} 차례!' },
  'party.next': { de: 'Nächster dran', en: 'Next up', ko: '다음 차례' },
  'party.waitNext': { de: 'Warte, bis {name} weitergibt …', en: 'Waiting for {name} to pass on …', ko: '{name}이(가) 넘기기를 기다리는 중 …' },
  'party.err.disabled': { de: 'Der Party-Server ist nicht eingerichtet.', en: 'The party server is not set up.', ko: '파티 서버가 설정되지 않았습니다.' },
  'party.err.create': { de: 'Party konnte nicht gestartet werden.', en: 'Could not start the party.', ko: '파티를 시작할 수 없습니다.' },
  'party.err.join': { de: 'Beitreten fehlgeschlagen.', en: 'Could not join.', ko: '참가하지 못했습니다.' },
  'party.err.notFound': { de: 'Kein Raum mit diesem Code gefunden.', en: 'No room found with that code.', ko: '해당 코드의 방을 찾을 수 없습니다.' },
  'party.defaultName': { de: 'Party', en: 'Party', ko: '파티' },
  'party.connectionLost': {
    de: 'Verbindung unterbrochen – versuche es weiter …',
    en: 'Connection lost – still trying …',
    ko: '연결이 끊겼어요 – 계속 시도 중 …',
  },
  'party.qr': { de: 'QR-Code', en: 'QR code', ko: 'QR 코드' },
  'party.qrAlt': { de: 'QR-Code zum Beitreten der Party', en: 'QR code to join the party', ko: '파티 참가용 QR 코드' },
  'party.qrHint': {
    de: 'Mit der Handy-Kamera scannen – schon ist man dabei.',
    en: 'Scan with the phone camera to join.',
    ko: '휴대폰 카메라로 스캔하면 바로 참가해요.',
  },
  'party.spinning': { de: 'Dreht gleich …', en: 'Spinning …', ko: '곧 돌아가요 …' },
  'party.skip': { de: '{name} überspringen', en: 'Skip {name}', ko: '{name} 건너뛰기' },
  'party.removeName': { de: '{name} entfernen', en: 'Remove {name}', ko: '{name} 삭제' },
  'party.codePlaceholder': { de: 'z. B. K7Q2MX', en: 'e.g. K7Q2MX', ko: '예: K7Q2MX' },
  'party.joining': { de: 'Trete bei …', en: 'Joining …', ko: '참가 중 …' },
  'party.creating': { de: 'Party wird erstellt …', en: 'Creating party …', ko: '파티 만드는 중 …' },
  'party.leaveConfirm': {
    de: 'Party wirklich verlassen? Namen und Spielstand auf diesem Gerät gehen verloren.',
    en: 'Really leave the party? Names and progress on this device will be lost.',
    ko: '정말 파티를 나갈까요? 이 기기의 이름과 진행 상황이 사라져요.',
  },
  'party.err.network': {
    de: 'Keine Verbindung zum Party-Server. Bist du online?',
    en: 'Can’t reach the party server. Are you online?',
    ko: '파티 서버에 연결할 수 없어요. 인터넷에 연결되어 있나요?',
  },
  'party.err.notYourTurn': { de: 'Du bist gerade nicht dran.', en: 'It’s not your turn.', ko: '지금은 당신 차례가 아니에요.' },
  'party.err.tooManyPlayers': { de: 'Maximal 50 Namen pro Party.', en: 'At most 50 names per party.', ko: '파티당 최대 50명까지예요.' },
  'party.err.tooManySongs': { de: 'Maximal 1000 Songs pro Party.', en: 'At most 1000 songs per party.', ko: '파티당 최대 1000곡까지예요.' },
  'party.err.rateLimited': {
    de: 'Zu viele Versuche – bitte kurz warten.',
    en: 'Too many attempts – please wait a moment.',
    ko: '시도가 너무 많아요 – 잠시 기다려 주세요.',
  },
  'party.err.busy': { de: 'Gerade viel los – bitte nochmal tippen.', en: 'Busy right now – please tap again.', ko: '지금 바빠요 – 다시 눌러 주세요.' },
  'party.err.notAllowed': { de: 'Das darf nur der Gastgeber.', en: 'Only the host can do that.', ko: '호스트만 할 수 있어요.' },
  'party.err.action': { de: 'Das hat nicht geklappt – bitte nochmal.', en: 'That didn’t work – please try again.', ko: '실패했어요 – 다시 시도해 주세요.' },
  'party.err.gone': { de: 'Die Party ist beendet.', en: 'The party has ended.', ko: '파티가 종료되었습니다.' },

  'result.search': { de: 'Auf Spotify suchen', en: 'Search on Spotify', ko: 'Spotify에서 검색' },
  'convert.textareaLabel': { de: 'Songliste', en: 'Song list', ko: '노래 목록' },
  'convert.order': { de: 'Reihenfolge pro Zeile', en: 'Order per line', ko: '줄당 순서' },
  'convert.orderTitleFirst': { de: 'Titel – Interpret', en: 'Title – Artist', ko: '제목 – 아티스트' },
  'convert.orderArtistFirst': { de: 'Interpret – Titel', en: 'Artist – Title', ko: '아티스트 – 제목' },
  'convert.nameLabel': { de: 'Name der neuen Playlist', en: 'New playlist name', ko: '새 플레이리스트 이름' },
  'convert.parsedCount': { de: '{n} Songs erkannt', en: '{n} songs detected', ko: '{n}곡 인식됨' },
  'convert.search': { de: 'Auf Spotify suchen', en: 'Search on Spotify', ko: 'Spotify에서 검색' },
  'convert.matching': {
    de: 'Suche Treffer… {done}/{total}',
    en: 'Finding matches… {done}/{total}',
    ko: '일치 항목 검색 중… {done}/{total}',
  },
  'convert.included': {
    de: '{n} von {total} werden übernommen',
    en: '{n} of {total} will be added',
    ko: '{total}곡 중 {n}곡 추가됨',
  },
  'convert.confidence.high': { de: 'Sicher', en: 'Strong', ko: '확실' },
  'convert.confidence.medium': { de: 'Prüfen', en: 'Check', ko: '확인' },
  'convert.confidence.low': { de: 'Unsicher', en: 'Weak', ko: '불확실' },
  'convert.confidence.none': { de: 'Kein Treffer', en: 'No match', ko: '없음' },
  'convert.noMatch': { de: 'Kein Treffer auf Spotify', en: 'No match on Spotify', ko: 'Spotify에 일치 항목 없음' },
  'convert.swapped': {
    de: 'Reihenfolge automatisch korrigiert (Titel/Interpret vertauscht)',
    en: 'Order auto-corrected (title/artist swapped)',
    ko: '순서 자동 교정됨 (제목/아티스트 바뀜)',
  },
  'convert.otherMatches': { de: 'Andere Treffer', en: 'Other matches', ko: '다른 결과' },
  'convert.creating': { de: 'Erstelle Playlist…', en: 'Creating playlist…', ko: '플레이리스트 생성 중…' },
  'convert.doneTitle': { de: 'Fertig!', en: 'Done!', ko: '완료!' },
  'convert.doneText': {
    de: '„{name}“ wurde mit {n} Songs erstellt.',
    en: '“{name}” was created with {n} songs.',
    ko: '“{name}” 플레이리스트가 {n}곡으로 생성되었습니다.',
  },
  'convert.useHere': { de: 'Hier direkt verwenden', en: 'Use it here', ko: '여기서 바로 사용' },
  'convert.openSpotify': { de: 'In Spotify öffnen', en: 'Open in Spotify', ko: 'Spotify에서 열기' },
  'convert.restart': { de: 'Neue Konvertierung', en: 'New conversion', ko: '새 변환' },
  'convert.emptyInput': { de: 'Bitte zuerst eine Songliste einfügen.', en: 'Please paste a song list first.', ko: '먼저 노래 목록을 붙여넣으세요.' },
  'convert.nothingSelected': { de: 'Keine Songs ausgewählt.', en: 'No songs selected.', ko: '선택된 노래가 없습니다.' },
  'convert.searchFailed': { de: 'Die Suche ist fehlgeschlagen.', en: 'The search failed.', ko: '검색에 실패했습니다.' },
  'convert.createFailed': { de: 'Playlist konnte nicht erstellt werden.', en: 'Could not create the playlist.', ko: '플레이리스트를 만들 수 없습니다.' },
  'convert.noUser': { de: 'Spotify-Konto nicht erkannt. Bitte neu verbinden.', en: 'Spotify account not detected. Please reconnect.', ko: 'Spotify 계정을 확인할 수 없습니다. 다시 연결하세요.' },

  // ── Konverter – Erklärungen (Eingabe) ──
  'convert.help.1': {
    de: 'In deiner App (Melon, YouTube Music …) die Songs markieren und kopieren.',
    en: 'In your app (Melon, YouTube Music …) select and copy the songs.',
    ko: '앱(Melon, YouTube Music 등)에서 노래를 선택해 복사하세요.',
  },
  'convert.help.2': {
    de: 'Hier einfügen – eine Zeile pro Song, z. B. „Dynamite – BTS“.',
    en: 'Paste them here – one song per line, e.g. “Dynamite – BTS”.',
    ko: '여기에 붙여넣으세요 – 한 줄에 한 곡, 예: “Dynamite – BTS”.',
  },
  'convert.help.3': {
    de: 'Auf „Auf Spotify suchen“ tippen. Jeder Song wird bei Spotify gesucht und der beste Treffer angezeigt.',
    en: 'Tap “Search on Spotify”. Each song is looked up on Spotify and the best match is shown.',
    ko: '“Spotify에서 검색”을 누르세요. 각 곡을 Spotify에서 찾아 가장 잘 맞는 결과를 보여줍니다.',
  },
  'convert.help.4': {
    de: 'Treffer prüfen und „Playlist erstellen“ – fertig ist deine Spotify-Playlist.',
    en: 'Check the matches and “Create playlist” – your Spotify playlist is ready.',
    ko: '결과를 확인하고 “플레이리스트 만들기” – Spotify 플레이리스트 완성.',
  },
  'convert.permNote': {
    de: 'Danach kannst du die gefundenen Songs sofort „Direkt hier rollen“ – ganz ohne Spotify-Playlist. (Eine echte Spotify-Playlist anzulegen ist mit privaten Apps nicht mehr möglich, dazu unten mehr.)',
    en: 'Afterwards you can “Roll here directly” with the found songs – no Spotify playlist needed. (Creating a real Spotify playlist is no longer possible with personal apps – more below.)',
    ko: '그다음 찾은 노래로 바로 “여기서 돌리기”를 할 수 있어요 – Spotify 플레이리스트 없이도. (개인 앱으로는 실제 Spotify 플레이리스트 생성이 더 이상 불가능합니다.)',
  },
  'convert.writeNote': {
    de: 'Hinweis: Eine echte Spotify-Playlist kann diese App nicht mehr anlegen – Spotify erlaubt privaten Apps (Development Mode) seit Ende 2024 keinen Schreibzugriff mehr. Kein Problem: Mit „Direkt hier rollen“ nutzt du die Songs sofort im Roulette, und mit „Als Datei speichern“ sicherst du sie (auch für den Gast-Modus).',
    en: 'Note: this app can no longer create a real Spotify playlist – since late 2024 Spotify blocks write access for personal apps (Development Mode). No problem: “Roll here directly” uses the songs right away, and “Save as file” backs them up (also for guest mode).',
    ko: '참고: 이 앱은 더 이상 실제 Spotify 플레이리스트를 만들 수 없습니다 – 2024년 말부터 Spotify가 개인 앱(Development Mode)의 쓰기 접근을 차단합니다. 괜찮아요: “여기서 돌리기”로 노래를 바로 사용하고, “파일로 저장”으로 백업하세요 (게스트 모드용으로도).',
  },
  'convert.useHereTracks': { de: 'Direkt hier rollen ({n})', en: 'Roll here directly ({n})', ko: '여기서 바로 돌리기 ({n})' },
  'convert.exportJson': { de: 'Als Datei speichern', en: 'Save as file', ko: '파일로 저장' },
  'convert.createSpotify': { de: 'Auf Spotify anlegen', en: 'Create on Spotify', ko: 'Spotify에 만들기' },
  'convert.createSpotifyHint': {
    de: 'nur mit Firmen-Zugang',
    en: 'business access only',
    ko: '기업 액세스 전용',
  },
  'convert.orderHint': {
    de: 'Keine Sorge – die Reihenfolge wird automatisch erkannt. Dieser Schalter hilft nur bei kniffligen Fällen.',
    en: "Don't worry – the order is detected automatically. This switch only helps in tricky cases.",
    ko: '걱정 마세요 – 순서는 자동으로 인식됩니다. 이 스위치는 까다로운 경우에만 도움이 됩니다.',
  },

  // ── Konverter – Legende (Prüfen) ──
  'convert.legend.title': { de: 'Was bedeuten die Markierungen?', en: 'What do the labels mean?', ko: '표시의 의미는?' },
  'convert.legend.high': {
    de: 'Sicher – sehr wahrscheinlich der richtige Song, automatisch ausgewählt.',
    en: 'Strong – very likely the right song, selected automatically.',
    ko: '확실 – 거의 확실히 맞는 곡, 자동 선택됨.',
  },
  'convert.legend.medium': {
    de: 'Prüfen – wahrscheinlich richtig, schau kurz drüber. Ist ebenfalls ausgewählt.',
    en: 'Check – probably right, give it a quick look. Also selected.',
    ko: '확인 – 아마 맞음, 한번 확인하세요. 역시 선택됨.',
  },
  'convert.legend.low': {
    de: 'Unsicher – schwacher Treffer, standardmäßig NICHT ausgewählt. Bei Bedarf selbst anhaken.',
    en: 'Weak – poor match, NOT selected by default. Tick it yourself if it fits.',
    ko: '불확실 – 약한 결과, 기본적으로 선택 안 됨. 맞으면 직접 체크하세요.',
  },
  'convert.legend.none': {
    de: 'Kein Treffer – Spotify hat nichts gefunden (siehe Diagnose, was gesucht wurde).',
    en: 'No match – Spotify found nothing (see Diagnostics for what was searched).',
    ko: '없음 – Spotify가 찾지 못함 (검색 내용은 진단 참조).',
  },
  'convert.legend.swap': {
    de: '↔ – Titel und Interpret waren vertauscht und wurden automatisch korrigiert.',
    en: '↔ – title and artist were swapped and got auto-corrected.',
    ko: '↔ – 제목과 아티스트가 바뀌어 자동 교정되었습니다.',
  },
  'convert.legend.check': {
    de: 'Häkchen – bestimmt, ob der Song in die neue Playlist kommt.',
    en: 'Checkbox – decides whether the song goes into the new playlist.',
    ko: '체크박스 – 곡을 새 플레이리스트에 넣을지 결정합니다.',
  },
  'convert.legend.alts': {
    de: '„Andere Treffer“ – zeigt weitere Kandidaten; tippe einen an, um ihn stattdessen zu nehmen.',
    en: '“Other matches” – shows more candidates; tap one to use it instead.',
    ko: '“다른 결과” – 다른 후보를 보여줍니다; 눌러서 대신 선택하세요.',
  },

  // ── Konverter – Diagnose ──
  'convert.debug.show': { de: 'Diagnose', en: 'Diagnostics', ko: '진단' },
  'convert.debug.queries': { de: 'Suchanfragen an Spotify', en: 'Search queries to Spotify', ko: 'Spotify 검색 쿼리' },
  'convert.debug.hits': { de: '{n} Treffer', en: '{n} hits', ko: '{n}개 결과' },
  'convert.debug.zeroHits': { de: '0 Treffer', en: '0 hits', ko: '0개 결과' },
  'convert.debug.scores': { de: 'Bewertete Kandidaten (Titel / Interpret / gesamt)', en: 'Scored candidates (title / artist / total)', ko: '평가된 후보 (제목 / 아티스트 / 합계)' },
  'convert.debug.noCandidates': {
    de: 'Spotify hat für keine Suchanfrage Ergebnisse geliefert – daher 0 %. Der Song existiert vermutlich, aber die Katalog-Suche ist eingeschränkt (siehe Hinweis oben).',
    en: 'Spotify returned no results for any query – hence 0%. The song likely exists, but catalog search is restricted (see note above).',
    ko: '어떤 쿼리에도 Spotify가 결과를 반환하지 않아 0%입니다. 곡은 존재하지만 카탈로그 검색이 제한되어 있습니다 (위 안내 참조).',
  },
  'convert.searchWarning': {
    de: 'Bei {n} von {total} Songs liefert die Spotify-Katalog-Suche keine Treffer. Das ist fast immer die Development-Mode-Einschränkung: Für die volle Suche muss deine Spotify-App den „Extended Quota Mode“ haben (im Developer-Dashboard beantragen). Die perfekt geschriebenen Songs sind also nicht das Problem – die Suche selbst wird gedrosselt.',
    en: 'For {n} of {total} songs Spotify’s catalog search returns nothing. This is almost always the Development Mode restriction: full search needs your Spotify app to have “Extended Quota Mode” (request it in the developer dashboard). The correctly spelled songs aren’t the problem – search itself is throttled.',
    ko: '{total}곡 중 {n}곡에 대해 Spotify 카탈로그 검색이 아무것도 반환하지 않습니다. 이는 거의 항상 Development Mode 제한입니다: 전체 검색을 하려면 Spotify 앱에 “Extended Quota Mode”가 필요합니다 (개발자 대시보드에서 요청). 올바르게 입력된 곡이 문제가 아니라 검색 자체가 제한됩니다.',
  },

  'picker.loading': { de: 'Playlists werden geladen…', en: 'Loading playlists…', ko: '플레이리스트 불러오는 중…' },
  'picker.empty': {
    de: 'Es wurden keine Playlists in deinem Spotify-Konto gefunden.',
    en: 'No playlists were found in your Spotify account.',
    ko: 'Spotify 계정에서 플레이리스트를 찾지 못했습니다.',
  },
  'picker.foreign': {
    de: '{name} – von Spotify erstellt, über die API evtl. nicht ladbar',
    en: '{name} – created by Spotify, may not be loadable via the API',
    ko: '{name} – Spotify 제작, API로 불러오지 못할 수 있음',
  },

  // ── Genre-Picker ──
  'discover.title': { de: 'Nach Genre entdecken', en: 'Discover by genre', ko: '장르로 찾기' },
  'discover.subtitle': {
    de: 'Songs aus ganz Spotify – wähle ein Genre.',
    en: 'Songs from all of Spotify – pick a genre.',
    ko: 'Spotify 전체에서 – 장르를 선택하세요.',
  },
  'discover.loadGenre': { de: '{genre} laden', en: 'Load {genre}', ko: '{genre} 불러오기' },
  'discover.chooseGenre': { de: 'Genre wählen', en: 'Choose a genre', ko: '장르 선택' },

  // ── Artist-/Album-Picker (Chips) ──
  'artist.title': { de: 'Songs nach Artist', en: 'Songs by artist', ko: '아티스트별 노래' },
  'artist.subtitle': {
    de: 'Füge Artists hinzu – gezogen werden zufällige Songs von ihnen.',
    en: 'Add artists – random songs by them will be drawn.',
    ko: '아티스트를 추가하세요 – 해당 아티스트의 랜덤 노래를 뽑습니다.',
  },
  'artist.placeholder': { de: 'Artist eingeben, z. B. Adele', en: 'Enter an artist, e.g. Adele', ko: '아티스트 입력, 예: Adele' },
  'artist.noun': { de: 'Artist', en: 'Artist', ko: '아티스트' },
  'album.title': { de: 'Songs nach Album', en: 'Songs by album', ko: '앨범별 노래' },
  'album.subtitle': {
    de: 'Füge Alben hinzu – gezogen werden zufällige Songs daraus. Interpret angeben, wenn der Albumname mehrdeutig ist.',
    en: 'Add albums – random songs from them will be drawn. Add the artist if the album name is ambiguous.',
    ko: '앨범을 추가하세요 – 해당 앨범의 랜덤 노래를 뽑습니다. 앨범 이름이 모호하면 아티스트를 입력하세요.',
  },
  'album.placeholder': { de: 'Album, z. B. Thriller', en: 'Album, e.g. Thriller', ko: '앨범, 예: Thriller' },
  'album.secondary': { de: 'Interpret (optional)', en: 'Artist (optional)', ko: '아티스트 (선택)' },
  'album.noun': { de: 'Album', en: 'Album', ko: '앨범' },
  'chip.limit': { de: 'Songs pro {noun}', en: 'Songs per {noun}', ko: '{noun}당 노래 수' },
  'chip.all': { de: 'Alle', en: 'All', ko: '전체' },
  'chip.suggestions': { de: 'Vorschläge:', en: 'Suggestions:', ko: '추천:' },
  'chip.load': { de: 'Songs laden ({n})', en: 'Load songs ({n})', ko: '노래 불러오기 ({n})' },
  'chip.addItem': { de: '{noun} hinzufügen', en: 'Add {noun}', ko: '{noun} 추가' },
  'chip.removeItem': { de: '{name} entfernen', en: 'Remove {name}', ko: '{name} 제거' },

  // ── Songs verwalten ──
  'sm.hint': {
    de: 'Tippe auf einen Song, um ihn aus dem Pool zu nehmen (oder zurückzuholen). Entfernte Songs werden beim Roulette nicht mehr gezogen.',
    en: 'Tap a song to remove it from the pool (or bring it back). Removed songs are no longer drawn in the roulette.',
    ko: '노래를 탭하면 풀에서 제외(또는 복구)됩니다. 제외된 노래는 룰렛에서 뽑히지 않습니다.',
  },
  'sm.search': { de: 'In dieser Playlist suchen…', en: 'Search this playlist…', ko: '이 플레이리스트 검색…' },
  'sm.sort': { de: 'Sortieren', en: 'Sort', ko: '정렬' },
  'sm.sort.playlist': { de: 'Playlist-Reihenfolge', en: 'Playlist order', ko: '플레이리스트 순서' },
  'sm.sort.title': { de: 'Titel A–Z', en: 'Title A–Z', ko: '제목 가나다순' },
  'sm.sort.artist': { de: 'Artist A–Z', en: 'Artist A–Z', ko: '아티스트 가나다순' },
  'sm.sort.album': { de: 'Album A–Z', en: 'Album A–Z', ko: '앨범 가나다순' },
  'sm.sort.duration': { de: 'Dauer (kurz → lang)', en: 'Duration (short → long)', ko: '길이 (짧은 → 긴)' },
  'sm.sort.pool': { de: 'Entfernte zuerst', en: 'Removed first', ko: '제외된 것 먼저' },
  'sm.colTitle': { de: 'Titel', en: 'Title', ko: '제목' },
  'sm.colAlbum': { de: 'Album', en: 'Album', ko: '앨범' },
  'sm.min': { de: 'Min.', en: 'min', ko: '분' },
  'sm.hour': { de: 'Std.', en: 'h', ko: '시간' },
  'sm.inPool': { de: '{n} im Pool', en: '{n} in pool', ko: '풀에 {n}곡' },
  'sm.removed': { de: '{n} entfernt', en: '{n} removed', ko: '{n}곡 제외됨' },
  'sm.remove': { de: 'Entfernen', en: 'Remove', ko: '제외' },
  'sm.restore': { de: 'Zurückholen', en: 'Restore', ko: '복구' },
  'sm.removeTitle': { de: 'Aus dem Pool entfernen', en: 'Remove from pool', ko: '풀에서 제외' },
  'sm.restoreTitle': { de: 'Zurück in den Pool holen', en: 'Bring back into the pool', ko: '풀로 복구' },
  'sm.noResults': { de: 'Keine Treffer für „{q}“.', en: 'No matches for “{q}”.', ko: '“{q}”에 대한 결과 없음.' },
  'sm.emptyPlaylist': {
    de: 'Diese Playlist enthält keine Songs.',
    en: 'This playlist has no songs.',
    ko: '이 플레이리스트에는 노래가 없습니다.',
  },

  // ── Ergebnis ──
  'result.kicker': { de: 'Dein Song 🎤', en: 'Your song 🎤', ko: '당신의 노래 🎤' },
  'result.open': { de: 'Auf Spotify öffnen', en: 'Open in Spotify', ko: 'Spotify에서 열기' },
  'result.again': { de: 'Spin', en: 'Spin', ko: 'Spin' },
  'roulette.spinningSr': {
    de: 'Das Roulette dreht – gleich steht dein Song fest.',
    en: 'The roulette is spinning – your song is coming up.',
    ko: '룰렛이 돌아가요 – 곧 노래가 정해져요.',
  },
  'result.karaoke': { de: 'Karaoke-Video', en: 'Karaoke video', ko: '노래방 영상' },
  'result.karaokeAria': {
    de: 'Karaoke-Version von „{title}“ auf YouTube suchen',
    en: 'Find a karaoke version of “{title}” on YouTube',
    ko: 'YouTube에서 “{title}” 노래방 버전 찾기',
  },
  'result.spotifyShort': { de: 'Spotify', en: 'Spotify', ko: 'Spotify' },
  'result.openElsewhere': {
    de: 'Auf anderer Plattform öffnen',
    en: 'Open on another platform',
    ko: '다른 플랫폼에서 열기',
  },

  // ── Roulette ──
  'roulette.surprise': { de: 'Große Überraschung …', en: 'Big surprise …', ko: '깜짝 등장 …' },
  'roulette.which': { de: 'Welcher Song kommt?', en: 'Which song will it be?', ko: '어떤 노래가 나올까요?' },

  // ── Einstellungen ──
  'settings.title': { de: 'Einstellungen', en: 'Settings', ko: '설정' },
  'settings.close': { de: 'Schließen', en: 'Close', ko: '닫기' },
  'settings.language': { de: 'Sprache', en: 'Language', ko: '언어' },
  'settings.sound': { de: 'Sound', en: 'Sound', ko: '소리' },
  'settings.soundHint': {
    de: 'Tick- und Reveal-Geräusche',
    en: 'Tick and reveal sounds',
    ko: '틱 및 공개 효과음',
  },
  'settings.surprise': { de: 'Überraschungs-Modus', en: 'Surprise mode', ko: '깜짝 모드' },
  'settings.surpriseHint': {
    de: 'Cover & Titel im Roulette verstecken – volle Überraschung',
    en: 'Hide cover & title in the roulette – full surprise',
    ko: '룰렛에서 커버와 제목 숨기기 – 완전한 서프라이즈',
  },
  'settings.reset': { de: 'Gezogene Songs zurücksetzen', en: 'Reset drawn songs', ko: '뽑은 노래 초기화' },
  'settings.resetHint': {
    de: '{n} bereits gezogen – wieder in den Pool holen',
    en: '{n} already drawn – bring back into the pool',
    ko: '{n}곡 이미 뽑음 – 풀로 되돌리기',
  },
  'settings.resetHintNone': {
    de: 'Aktuell sind keine Songs als gezogen markiert',
    en: 'No songs are currently marked as drawn',
    ko: '현재 뽑힌 것으로 표시된 노래가 없습니다',
  },
  'settings.disconnect': { de: 'Spotify trennen', en: 'Disconnect Spotify', ko: 'Spotify 연결 해제' },
  'settings.disconnectHint': {
    de: 'Abmelden und Verbindung lösen',
    en: 'Sign out and disconnect',
    ko: '로그아웃 및 연결 해제',
  },
  'settings.exportGuest': {
    de: 'Gast-Playlist exportieren',
    en: 'Export guest playlist',
    ko: '게스트 플레이리스트 내보내기',
  },
  'settings.exportGuestHint': {
    de: 'JSON für den Login-freien Gast-Modus herunterladen (nach public/ legen)',
    en: 'Download JSON for the login-free guest mode (place in public/)',
    ko: '로그인 없는 게스트 모드용 JSON 다운로드 (public/에 넣기)',
  },
  'settings.exitGuest': { de: 'Zur Startseite', en: 'Back to start', ko: '처음 화면으로' },
  'settings.leavePartyHint': {
    de: 'Zurück zur Playlist-Auswahl',
    en: 'Back to the playlist selection',
    ko: '플레이리스트 선택으로 돌아가기',
  },
  'settings.exitGuestHint': {
    de: 'Zum Begrüßungsbildschirm (Spotify optional)',
    en: 'To the welcome screen (Spotify optional)',
    ko: '시작 화면으로 (Spotify 선택)',
  },

  // ── App: Spinner & Fehler ──
  'app.checking': { de: 'Verbindung wird geprüft…', en: 'Checking connection…', ko: '연결 확인 중…' },
  'app.loadingSongs': { de: 'Songs werden geladen…', en: 'Loading songs…', ko: '노래 불러오는 중…' },
  'error.noSongs': {
    de: 'Es sind keine Songs geladen. Bitte eine Playlist mit Songs wählen.',
    en: 'No songs loaded. Please choose a playlist with songs.',
    ko: '불러온 노래가 없습니다. 노래가 있는 플레이리스트를 선택하세요.',
  },
  'error.allExcluded': {
    de: 'Alle Songs wurden aus dem Pool entfernt. Hole unter „Songs verwalten“ welche zurück.',
    en: 'All songs were removed from the pool. Bring some back under “Manage songs”.',
    ko: '모든 노래가 풀에서 제외되었습니다. “노래 관리”에서 일부를 복구하세요.',
  },
  'error.pickFailed': {
    de: 'Song konnte nicht ausgewählt werden. Bitte erneut versuchen.',
    en: 'Could not pick a song. Please try again.',
    ko: '노래를 뽑지 못했습니다. 다시 시도하세요.',
  },
  'error.emptyPlaylist': {
    de: 'Diese Playlist enthält keine abspielbaren Songs. Bitte eine andere wählen.',
    en: 'This playlist has no playable songs. Please choose another.',
    ko: '이 플레이리스트에는 재생 가능한 노래가 없습니다. 다른 것을 선택하세요.',
  },
  'error.emptyArtist': {
    de: 'Für diese Artists wurden keine Songs gefunden. Prüfe die Schreibweise.',
    en: 'No songs found for these artists. Check the spelling.',
    ko: '해당 아티스트의 노래를 찾지 못했습니다. 철자를 확인하세요.',
  },
  'error.emptyAlbum': {
    de: 'Für diese Alben wurden keine Songs gefunden. Prüfe die Schreibweise.',
    en: 'No songs found for these albums. Check the spelling.',
    ko: '해당 앨범의 노래를 찾지 못했습니다. 철자를 확인하세요.',
  },
  'error.emptyGenre': {
    de: 'Keine Songs für dieses Genre gefunden. Versuch ein anderes Genre.',
    en: 'No songs found for this genre. Try another genre.',
    ko: '이 장르의 노래를 찾지 못했습니다. 다른 장르를 시도하세요.',
  },
}
