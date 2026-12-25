# 🎯 Dartzähler

Open-Source-Dart-Punktezähler als **PWA** (Progressive Web App) für **Handy und Tablet**.
Läuft offline, ohne Account, ohne App-Store.

## App installieren

Adresse: <https://lucxs004.github.io/dartzaehler/>

- **iPhone/iPad:** in Safari öffnen, Teilen-Symbol → „Zum Home-Bildschirm“
- **Android:** in Chrome öffnen, Menü → „App installieren“

Nach dem ersten Öffnen läuft die App auch offline. Jeder Merge auf `main` wird automatisch veröffentlicht.

## Entwickeln

Voraussetzung: [Node.js](https://nodejs.org) (LTS) und Git.

```bash
npm install
npm run dev      # Dev-Server starten
npm test         # Tests der Spiellogik
npm run build    # Produktions-Build nach dist/
npm run preview  # Build lokal ansehen (inkl. Service Worker)
```

## Testen am PC

Die App ist für Touch-Geräte gebaut, lässt sich aber vollständig am PC testen:

1. **Browser-Emulation:** `npm run dev`, dann `http://localhost:5173/dartzaehler/` in Chrome/Edge öffnen,
   `F12` → `Strg+Shift+M` (Gerätesymbolleiste) → z. B. „iPhone 14“ oder „iPad“ wählen.
   Hoch-/Querformat über das Drehsymbol umschalten.
2. **Echtes Handy im WLAN:** `npm run dev` zeigt eine `Network:`-Adresse
   (z. B. `http://192.168.178.20:5173/dartzaehler/`). Diese am Handy im selben WLAN öffnen.
   Ggf. Windows-Firewall für Node.js freigeben.
3. **Offline/PWA testen:** `npm run build && npm run preview`, dann in den DevTools unter
   *Application → Service Workers* „Offline“ aktivieren.

> Hinweis: Installation als App und Service Worker funktionieren am Handy nur über **HTTPS**
> (oder `localhost`). Dafür die veröffentlichte Version nutzen (siehe oben).

## Zusammenarbeit

Zwei Entwickler, jeder mit eigenem Claude. Regeln: siehe [`CLAUDE.md`](CLAUDE.md),
aktueller Stand: siehe [`HANDOFF.md`](HANDOFF.md).

## Lizenz

[MIT](LICENSE)
