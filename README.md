# 🎤 Karaoke Roulette

Lass den Zufall entscheiden, was du heute singst – **ohne Anmeldung**, allein oder
als **Party**. Ein Case-Opening-artiges Roulette zieht einen Song, die App zeigt
Cover, Titel, Interpret und einen Link zur **Karaoke-Version** (Begleitmusik +
Text). Spotify ist optional.

> Start → Playlist wählen → **Spin** → Roulette → Song + „Karaoke-Video" → singen. 🎶

---

## ✨ Features

**Ohne Login (der Hauptweg)**
- **Fertige Karaoke-Playlists:** Top 100 International, Deutsche Hits, K-Pop,
  Disney, 90er & 2000er, Latino.
- **Eigene Playlists** anlegen, bearbeiten, löschen – dauerhaft im Browser
  gespeichert. Import aus Text („Titel – Interpret", auch komma-getrennt),
  **Sichern/Laden als Datei** und **Teilen per Link** (Playlist steckt im Link).
- **Echte Album-Cover** ohne Login (iTunes-Suche über einen eigenen Proxy,
  gecacht; Listen laden kleine 300-px-Bilder, das Ergebnis 600 px).
- **Roulette** im CS:GO-Stil mit Seltenheits-Farben; **Gold** gibt es mit genau
  1/10 000 Chance – inklusive Konfetti. Ton & Vibration abschaltbar.
- **Karaoke-Video-Button:** sucht die Karaoke-Version des gezogenen Songs auf
  YouTube; daneben Spotify (öffnen bzw. suchen).
- **Keine Wiederholung**, Songs verwalten (einzelne aus dem Pool nehmen),
  Überraschungs-Modus (Cover/Titel verdeckt).

**🎉 Party-Modus – reihum singen**
- **Auf einem Gerät** (kein Server nötig): Namen eintragen, Handy herumreichen.
- **Mehrere Geräte** (optional, mit Party-Server): Raum-Code, **Einladungs-Link
  & QR-Code**, Gäste ohne Login. Alle Geräte sehen **live denselben Spin**.
- Nur wer dran ist, darf drehen; „Nächster dran" mit animierter Auslosung und
  Sound, „Nochmal" für dieselbe Person, Gastgeber kann **überspringen**.
- Reihenfolge **der Reihe nach** oder **zufällig (max. 2× hintereinander)**,
  „schon gesungen" standardmäßig gesperrt, Songs während der Party ergänzen.
- **Reload-fest:** gesperrtes Handy oder Neuladen beendet die Party nicht.

**App-Qualität**
- **Installierbar & offline startbar** (PWA: „Zum Startbildschirm", Service Worker).
- **Deutsch, English, 한국어** – inkl. aller Fehlermeldungen.
- **Barrierefrei:** Tastatur-Fokus, Screenreader-Ansagen für Spin/Ergebnis,
  zugänglicher Einstellungen-Dialog, ausreichende Kontraste, große Tippflächen,
  respektiert „reduzierte Bewegung".
- **Robust:** läuft auch bei blockiertem Browser-Speicher, Fehler werden
  verständlich angezeigt statt still zu scheitern.

**Optional mit Spotify:** eigene Playlists laden, Entdecken nach Genre/Artist/Album,
Playlist-Konverter (andere Apps → Liste fürs Roulette). Siehe unten.

---

## 🧱 Technik

- **Vite + React + TypeScript** (SPA), Spotify-/Party-Ansichten werden bei Bedarf
  nachgeladen.
- **Vercel Serverless Functions** unter `api/`: `cover.js` (Cover-Proxy),
  `party/*` (Party-Räume), `guest-playlist.js` (optional).
- **Upstash Redis** (optional) für den Online-Party-Modus – ein Key pro Raum,
  Änderungen laufen unter einer Raum-Sperre, Räume verfallen nach 6 h.
- **Web Audio API** für Ticks & Reveal-Sound (keine Audio-Dateien, schläft im
  Leerlauf), **Service Worker** für den Offline-Start.

### Projektstruktur

```
api/
├── cover.js            # iTunes-Cover-Proxy
├── guest-playlist.js   # (optional) Gast-Playlist live von Spotify
└── party/              # Party-Server: _core.js (Logik), _store.js (Upstash),
                        # create/join/state/players/songs/settings/spin/next/health
public/                 # Icons, manifest.webmanifest, sw.js (PWA)
scripts/
├── test-core.mjs       # Unit-Tests der Party-Logik (inkl. Nebenläufigkeit)
├── party-dev-server.mjs# lokaler Full-Stack-Server (dist + echte Endpunkte, In-Memory)
└── e2e/                # Playwright-Tests: solo, party-local, party-online
src/
├── App.tsx             # Screen-Flow / Zustand
├── components/         # Welcome, OfflineGuest, Home, Roulette, Result,
│                       # PartyLobby (Lobby/Übergang/Beitreten), SettingsPanel, …
├── party/              # useParty (online), localParty (ein Gerät), partyClient
├── data/               # Karaoke-Presets, eigene Playlists (Teilen/Sichern)
├── roulette/           # Gewinner-Logik, Easing, Audio, Konfetti
├── spotify/            # OAuth (PKCE), Web-API, iTunes-Cover, Konverter
├── i18n/               # Übersetzungen (de/en/ko) + useI18n / tr
├── storage/            # sicherer localStorage-Zugriff
└── styles/global.css
```

---

## 🚀 Schnellstart

```bash
npm install
npm run dev          # -> http://127.0.0.1:5173
```

Das reicht für alles ohne Login (fertige & eigene Playlists, lokale Party).
Spotify ist optional (siehe unten); ohne Client-ID wird der Spotify-Knopf einfach
ausgeblendet.

Weitere Befehle:

```bash
npm run build          # Produktions-Build nach dist/
npm run preview        # Build lokal ansehen
npm run typecheck      # TypeScript prüfen
npm run party:devserver  # dist/ + Party-API lokal (ohne Upstash) auf :4330
```

### Tests

```bash
npm test               # Party-Logik + Build + E2E (solo, Party lokal, Party online)
npm run test:party     # nur die Party-Logik (schnell, ohne Browser)
```

Die E2E-Tests brauchen Playwright mit Chromium
(`npm i -D playwright && npx playwright install chromium`). Sie starten den
lokalen Full-Stack-Server selbst und spielen u. a. eine Party mit zwei Geräten
durch (gleiches Lied auf beiden, Doppel-Tipp-Schutz, Reload, Überspringen),
prüfen Offline-Start und blockierten Speicher.

---

## 📱 Aufs Handy / online stellen

Deploy kostenlos auf **Vercel** – Schritt für Schritt in **[`DEPLOY.md`](./DEPLOY.md)**,
inklusive Einrichtung des **Party-Servers (Upstash Redis)** für Partys mit mehreren
Handys. Am Handy dann im Browser-Menü **„Zum Startbildschirm hinzufügen"** – die App
startet wie eine echte App und funktioniert auch ohne Netz.

---

## 🔐 Spotify Setup (optional, einmalig, ~3 Minuten)

> Nur nötig, wenn du eigene Spotify-Playlists laden willst. Alles andere läuft ohne.

Diese App braucht **nur eine Client-ID** – **kein** Client Secret.

### Schritt 1 – App im Spotify Developer Dashboard anlegen

1. Öffne das **[Spotify Developer Dashboard](https://developer.spotify.com/dashboard)**
   und melde dich mit deinem normalen Spotify-Account an.
2. Klicke auf **„Create app“**.
3. Fülle aus:
   - **App name:** z. B. `Karaoke Roulette`
   - **App description:** beliebig
   - **Redirect URI:** genau diesen Wert eintragen und **„Add“** klicken:
     ```
     http://127.0.0.1:5173/callback
     ```
     > ⚠️ Wichtig: Spotify verlangt für lokale Entwicklung **`127.0.0.1`**,
     > **nicht** `localhost`. Der Wert muss exakt mit dem in deiner `.env`
     > übereinstimmen.
   - **Which API/SDKs are you planning to use?** → **Web API** ankreuzen.
4. Speichern.

### Schritt 2 – Client-ID kopieren

1. Öffne deine App → **Settings**.
2. Kopiere die **Client ID**.

### Schritt 3 – Werte in die `.env` eintragen

Trage die kopierte Client-ID in deine `.env` ein:

```dotenv
VITE_SPOTIFY_CLIENT_ID=deine_client_id_hier

# Muss exakt der Redirect-URI aus dem Dashboard entsprechen:
VITE_SPOTIFY_REDIRECT_URI=http://127.0.0.1:5173/callback
```

**Das sind alle Werte, die du eintragen musst.** Kein Client Secret, keine weiteren
Keys.

### Schritt 4 – Dev-Server (neu) starten

```bash
npm run dev
```

Öffne **http://127.0.0.1:5173**, klicke auf **„Mit Spotify verbinden“**, bestätige den
Zugriff, wähle eine Playlist – fertig. 🎉

---

## ℹ️ Wichtige Spotify-Einschränkung (bitte lesen)

Neu erstellte Spotify-Apps befinden sich zunächst im **„Development Mode“**. In diesem
Modus kann die App **nur von Nutzern verwendet werden, die du im Dashboard manuell
freischaltest** (bis zu 25).

**Für diese persönliche App ist das genau richtig** – aber je nach Account kann es
sein, dass du dich einmalig selbst hinzufügen musst:

> Dashboard → deine App → **User Management** → deinen eigenen Spotify-Namen und die
> zu deinem Account gehörende **E-Mail** eintragen → speichern.

Falls der Login mit einem Zugriffs-Fehler abbricht, ist das fast immer die Ursache.
Es ist bewusst **keine** kompliziertere Lösung eingebaut, da dies für eine persönliche
MVP-App der einfachste und offizielle Weg ist.

### Abgefragte Berechtigungen (Scopes)

Nur **Lesezugriff** auf deine Playlists:

- `playlist-read-private`
- `playlist-read-collaborative`

Es werden **keine** Wiedergabe-Rechte und **keine** Schreibrechte angefragt.

---

## 🎡 Wie die Roulette-Animation funktioniert

1. **Vor** der Animation wird der Gewinner bestimmt (`roulette/engine.ts`), unter
   Berücksichtigung der bereits gezogenen Songs.
2. Ein Karten-Strip wird gebaut; der Gewinner sitzt an einer festen Position.
3. Die Animation (`components/Roulette.tsx`) berechnet die Ziel-Verschiebung, die den
   Gewinner exakt unter dem Marker zentriert, und fährt per `requestAnimationFrame`
   mit einer **Quintic-Ease-Out**-Kurve (schnell → langsam → STOP) über ~5 s dorthin.

Weil die Position aus der **verstrichenen Zeit** berechnet wird (nicht aus
Frame-Inkrementen), landet **immer derselbe, vorher bestimmte Song** – unabhängig von
der Bildwiederholrate. Ein winziger Versatz (< halbe Karte) sorgt dafür, dass der Stop
lebendig statt steril wirkt.

---

## 🛠️ Troubleshooting

### 403 „Forbidden“ beim Laden der Songs

Hintergrund: Mit der **Spotify-API-Migration (Feb. 2026)** wurde der alte Endpoint
`GET /playlists/{id}/tracks` **entfernt** (liefert 403) und durch
`GET /playlists/{id}/items` ersetzt. Diese App nutzt bereits den neuen Endpoint.

Wichtige Einschränkung seit der Migration: Playlist-**Inhalte** gibt es nur noch für
Playlists, die **dir selbst gehören** (oder bei denen du Mitbearbeiter bist). Fremde
Playlists – auch solche, denen du nur folgst, sowie von Spotify erstellte
(Discover Weekly, Daily Mix, Editorial) – liefern **403**.

**Lösung:** Wähle eine Playlist, die **du selbst erstellt** hast. Im Playlist-Picker
stehen deine eigenen Listen oben; fremde/Spotify-Listen sind mit einem grünen
**„Spotify“**-Badge markiert.

> Tipp: Lege in Spotify eine eigene Playlist „Karaoke“ an und füge ein paar Songs
> hinzu – die funktioniert.

### 403 auch bei **eigenen** Playlists

Dann ist dein Account vermutlich noch nicht für die App freigeschaltet
(Development Mode). Im **[Dashboard](https://developer.spotify.com/dashboard)** →
deine App → **User Management** → deinen Spotify-Namen + E-Mail hinzufügen, dann in der
App **„Spotify trennen“** und neu verbinden.

> Die Browser-Konsole (F12) zeigt bei API-Fehlern die genaue URL und Antwort von
> Spotify – hilfreich zur Eingrenzung.

---

## 🗃️ Datenspeicherung & Datenschutz

Alles Persönliche bleibt lokal im Browser (`localStorage`): eigene Playlists,
gezogene/entfernte Songs, Einstellungen, Cover-Cache, eine laufende Party und –
falls genutzt – die Spotify-Tokens.

Was die App verlässt:
- **Cover-Suche:** Titel + Interpret gehen an den eigenen Proxy (`/api/cover`) bzw.
  an die iTunes-Suche.
- **Online-Party:** Raumname, Songliste und eingetragene Namen liegen für max. 6 h
  auf dem Party-Server (Upstash). Geräte-IDs werden anderen nie angezeigt.
- **Spotify** (nur wenn verbunden) und der **Karaoke-Video-Link** (öffnet YouTube).
