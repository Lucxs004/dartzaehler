# Dartzähler-App – Projektregeln für Claude

Dieses Projekt wird von **zwei Personen mit je eigenem Claude** entwickelt.
Die Claudes kommunizieren ausschließlich über dieses Repo. Alles, was der
andere wissen muss, gehört in `HANDOFF.md`, Issues oder Commits.

## Pflicht zu Beginn jeder Sitzung
1. `git checkout main && git pull`
2. `HANDOFF.md` vollständig lesen (neueste Einträge stehen oben)
   und `PROJEKTUEBERSICHT.md` (verbindlicher Funktionsumfang) kennen
3. Offene Issues prüfen: `gh issue list`
4. Neuen Branch anlegen: `<name>/<feature>` (z. B. `lucas/checkout-tabelle`)

## Pflicht am Ende jeder Sitzung
1. `npm test` und `npm run build` müssen fehlerfrei laufen
2. Neuen Eintrag **oben** in `HANDOFF.md` einfügen (Format siehe dort), alte Einträge nie verändern
3. Committen, pushen, Pull Request erstellen (`gh pr create`). **Nie direkt auf `main` pushen.**

## Zusammenarbeit (verbindlich)
- **Branches kurz halten:** maximal 1–2 Tage bzw. ein Feature pro Branch, danach PR und Merge.
  Lieber mehrere kleine PRs als einen großen.
- **Keine Großumbauten ohne Absprache:** Keine Umbenennungen, Verschiebungen oder Refactorings
  über mehrere Dateien hinweg, die nicht zum aktuellen Issue gehören. Ideen dafür als Issue anlegen.
- **Öffentliche Funktionen in `src/logic/` nicht umbenennen oder ihre Signatur ändern**, ohne es
  in `HANDOFF.md` unter „Entscheidungen“ zu vermerken – der andere nutzt sie evtl. schon.
- **Neue npm-Pakete** nur, wenn nötig, und in `HANDOFF.md` vermerken.
- **Aufgaben über Issues:** Vor Arbeitsbeginn prüfen, ob das Issue schon jemandem zugewiesen ist;
  sonst selbst zuweisen (`gh issue edit <nr> --add-assignee @me`).
- **Vor jedem PR:** `git pull origin main` in den eigenen Branch, Konflikte lösen,
  danach `npm test` und `npm run build` erneut ausführen.
- **Merge-Konflikte in `HANDOFF.md`:** immer beide Einträge behalten, neuester oben.

## Zielplattform (verbindlich)
- **Einsatz nur auf Handy und Tablet (iPhone, Android, iPad).** Kein Desktop-Layout entwerfen.
- Der PC dient **nur zum Entwickeln und Testen** (Browser-Emulation, siehe README). Am PC
  wird die App als zentrierte Spalte angezeigt – das reicht.
- **Hauptgerät ist ein iPad im Querformat**, jede Ansicht zuerst dort prüfen (1180 × 820 und 1024 × 670).
  Hochformat (Handy) muss ebenfalls funktionieren.
- Touch-Ziele mindestens 48 × 48 px, keine Hover-abhängigen Funktionen, keine Tastatur-Pflicht.
- Safe-Area-Ränder (Notch, Home-Indicator) über `env(safe-area-inset-*)` berücksichtigen.
- **iOS beachten:** Alle Browser auf iOS nutzen WebKit → Safari ist der Maßstab.
  Kein automatischer Installations-Dialog auf iOS (Installation über „Zum Home-Bildschirm“).
  Vibration-API gibt es auf iOS nicht – nur als optionales Extra nutzen.
- App muss **offline** funktionieren (Service Worker via `vite-plugin-pwa`).
- Spielstand lokal speichern (localStorage/IndexedDB), keine Server, keine Accounts.

## Design (verbindlich)
- iOS-Look nach Apple Human Interface Guidelines: Systemschrift, Large Titles, gruppierte Listen,
  Segmented Controls, Tab-Leiste unten, Bottom Sheets
- iOS-Grautöne als Basis, Akzente Grün `#1E8C5A` (Haupt, Double), Rot `#D23F3A` (Triple, Bust, Löschen),
  Sand `#C9A15B` (Highlights); Hell/Dunkel per `prefers-color-scheme`
- Vermeiden: Farbverläufe, Neon/Glow, Emojis als Icons, Schatten-Karten überall, Marketing-Texte
- Ein einheitliches Linien-Icon-Set (z. B. Lucide)
- UI-Texte kurz und sachlich auf Deutsch
- Details: `PROJEKTUEBERSICHT.md`, Abschnitt 5.2

## Technik
- Vite + React + TypeScript, PWA über `vite-plugin-pwa`
- Tests: Vitest (`npm test`)
- **Spiellogik strikt getrennt von der UI:** alles Rechnen in `src/logic/`, ohne React-Importe
- Neue Spiellogik immer mit Test in `src/logic/*.test.ts`

## Konventionen
- Code, Variablennamen, Commit-Messages: Englisch
- UI-Texte und Doku: Deutsch
- Kleine, thematisch saubere Commits
- **Open Source:** keine Secrets, API-Keys oder persönlichen Daten ins Repo
