# Ablaufplan

Reihenfolge der Module bis zur ersten vollständigen Version (MVP, Minimum Viable Product).
Ziel, Dateien und Akzeptanzkriterien stehen in den [GitHub-Issues](https://github.com/Lucxs004/dartzaehler/issues).
Der Arbeitsstand wird nur dort gepflegt, nicht hier.

## Meilensteine

| Meilenstein | Fertig, wenn … | Issues |
|---|---|---|
| M1 Fundament | App ist per HTTPS am Handy installierbar, Spieler lassen sich anlegen und bleiben gespeichert. | #1, #2, #3, #4 |
| M2 X01 spielbar | Ein komplettes X01-Match mit Legs und Sets lässt sich spielen, pausieren und auswerten. | #5, #6, #7, #8, #9, #10 |
| M3 Statistik | Statistik pro Spieler und Spielverlauf sind sichtbar. | #11, #12 |
| M4 Cricket | Cricket ist mit gleicher Eingabe spielbar. | #13, #14 |
| M5 Turnier | Ein K.-o.-Turnier läuft vom Setzen bis zum Sieger, auch über mehrere Tage. | #15, #16, #17 |
| M6 Abschluss | Backup funktioniert, App ist auf echten Geräten geprüft. | #18, #19 |

## Issues und Abhängigkeiten

| Nr. | Issue | Bereich | Braucht vorher |
|---|---|---|---|
| #1 | Speicher-Schicht mit IndexedDB | Logik | – |
| #2 | Design-Grundlage und Navigation | UI | – |
| #3 | CI und Veröffentlichung über GitHub Pages | Infra | – |
| #4 | Spielerprofile verwalten | UI | #1, #2 |
| #5 | Match-Logik: Legs, Sets, Spielerwechsel, Undo | Logik | – |
| #6 | Checkout-Vorschläge | Logik | – |
| #7 | Spiel-Setup | UI | #1, #2, #4 |
| #8 | Dart-Eingabefeld und 3er-Anzeige mit Rundensumme | UI | #2 |
| #9 | X01-Spielbildschirm | UI | #1, #5, #6, #7, #8 |
| #10 | Pausieren, Fortsetzen, Zusammenfassung, Revanche | UI | #9 |
| #11 | Statistik-Berechnung X01 | Logik | #5 |
| #12 | Statistik-Ansicht und Spielverlauf | UI | #1, #2, #10, #11 |
| #13 | Cricket-Logik | Logik | #5 |
| #14 | Cricket-Spielbildschirm und Marks pro Runde | UI | #7, #8, #9, #10, #11, #12, #13 |
| #15 | Turnierbaum-Logik | Logik | – |
| #16 | Turnier anlegen und Baum anzeigen | UI | #1, #2, #4, #15 |
| #17 | Turnier spielen, korrigieren, fortsetzen | UI | #9, #10, #11, #16 |
| #18 | Backup exportieren und importieren | Logik | #1, #2 |
| #19 | Abnahme auf echten Geräten | Infra | #3, #12, #14, #17, #18 |

## Abweichung vom Vorschlag in Abschnitt 8

GitHub Pages steht am Anfang statt am Ende. Offline-Betrieb, Installation und „Bildschirm bleibt an“
funktionieren am Handy nur über HTTPS und lassen sich im WLAN-Test nicht prüfen.

## Aufteilung auf zwei Entwickler

- **Logik** (`src/logic/`, `src/storage/`): #1, #5, #6, #11, #13, #15, #18
- **UI** (`src/components/`, `src/screens/`): #2, #4, #7, #8, #9, #10, #12, #14, #16, #17
- Sofort parallel möglich, weil ohne Abhängigkeit: #1, #2, #3, #5, #6, #15
- Gemeinsame Schnittstelle ist `src/logic/model.ts`. Änderungen daran kommen in `HANDOFF.md`.
- #2 und #3 ändern beide `index.html` und `vite.config.ts`, daher nacheinander mergen.
