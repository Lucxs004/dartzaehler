# Dart Counter – Projektübersicht

> Grobe Übersicht als Grundlage für die Ablaufplanung mit Claude Code.
> Stand: 25.12.2026

## 1. Ziel

Open-Source-Dartzähler als **PWA** (Progressive Web App) mit integriertem **K.-o.-Turnierbaum**,
in den Spieler **manuell** gesetzt werden. Dauerhafte Spielerprofile mit Statistiken.
Kostenlos, ohne Account, offline nutzbar.

**Alleinstellungsmerkmal (USP):** Zähler + selbst bestückter Turnierbaum + Statistik in einer App,
Ergebnisse fließen automatisch in Baum und Spielerprofile. Bestehende Apps (DartCounter,
SmartDart, Pro Darts Zähler, NewTon) bieten Turniere, aber manuelle Platzierung ist dort nicht
dokumentiert bzw. an Abos/Accounts gebunden.

## 2. Rahmenbedingungen

| Punkt | Festlegung |
|---|---|
| Zielgeräte | Nur Handy und Tablet (iPhone, Android, iPad) |
| PC | Nur Entwicklung und Test (Browser-Emulation, WLAN-Test am Handy) |
| Ausrichtung | **Hauptansicht: iPad im Querformat.** Hochformat am Handy muss ebenfalls funktionieren |
| Bedienung | Touch, Ziele ≥ 48 × 48 px, keine Hover-/Tastatur-Abhängigkeit |
| Geräte pro Turnier | **Ein Gerät** – alle Matches eines Turniers laufen auf demselben Gerät |
| Offline | Pflicht (Service Worker) |
| Daten | Nur lokal (IndexedDB), kein Server, keine Accounts |
| iOS | Safari/WebKit ist Maßstab, Installation über „Zum Home-Bildschirm“ |
| Lizenz | MIT, öffentliches GitHub-Repo |

## 3. Technik (bereits aufgesetzt)

- Vite + React + TypeScript
- `vite-plugin-pwa` (Manifest, Service Worker, Icons)
- Vitest für Tests
- Spiellogik strikt getrennt von der UI: `src/logic/` ohne React-Importe

**Vorhanden:**
- `src/logic/x01.ts`: X01-Auswertung einer Aufnahme (Double-Out / Single-Out, Bust-Erkennung)
- `src/logic/x01.test.ts`: 7 Tests
- `src/App.tsx`: Platzhalter-UI (1 Spieler, 501, Eingabe Multiplikator + Segment)
- `CLAUDE.md`, `HANDOFF.md`, `README.md`, `LICENSE`

## 4. Zusammenarbeit

- Ob zu zweit (zwei Claude Code) oder allein entwickelt wird, ist noch offen –
  Regeln in `CLAUDE.md` gelten in beiden Fällen
- Workflow: Issue → eigener Branch (`name/feature`) → PR → Merge
- `HANDOFF.md` als Übergabeprotokoll (neue Einträge oben)

## 5. Funktionsumfang

### 5.1 Kern (MVP – erste nutzbare Version)

Die App hat **drei Spielmodi**: **X01**, **Cricket** und **Turnier**.

**Spielerprofile**
- [ ] Spieler anlegen, umbenennen, löschen
- [ ] Dauerhaft gespeichert, Grundlage für Statistik und Turnier

**Spiel-Setup (für X01 und Cricket)**
- [ ] Spieleranzahl wählen (1–12), Spieler aus Profilen auswählen
- [ ] Reihenfolge festlegen **oder per Button „Zufällige Reihenfolge“**
- [ ] Legs und Sets wählen (z. B. „First to 3 Legs“, „Best of 5 Sets“)

**Spielablauf (für X01 und Cricket)**
- [ ] **Anwurf wechselt pro Leg** automatisch reihum
- [ ] Aktiver Spieler deutlich hervorgehoben, **Live-Average** und geworfene Darts im Scoreboard
- [ ] **Pausieren / Fortsetzen / Abbrechen** eines Matches (auch nach App-Neustart)
- [ ] Nach dem Match: **Zusammenfassung** mit Match-Statistik und Button **„Revanche“**
      (gleiche Spieler, gleiche Einstellungen)
- [ ] **Bildschirm bleibt an** während eines Spiels (Wake Lock)

**Eingabefeld (für X01, Cricket und Turnier gleich)**
- [ ] Ein Button **pro Segment**: 1–20 und Bull (25) – ein Wurf auf 15 = ein Tipp auf „15“,
      kein Eintippen einzelner Ziffern
- [ ] Zusätzlich Buttons **Double** und **Triple**: zuerst Double/Triple antippen, dann die Zahl
      (z. B. `Triple` → `20` = T20). Ohne Vorwahl zählt Single.
- [ ] Double/Triple setzt sich nach jedem Dart automatisch auf Single zurück
- [ ] **Miss**-Button (0 Punkte) und **Undo**-Button
- [ ] Triple bei Bull gesperrt (gibt es nicht), Double-Bull = Bullseye (50)
- [ ] Großes Raster, das den unteren Bildschirm füllt: 5 Spalten.
      iPad quer: Spielstand links, Eingabefeld rechts über die ganze Höhe; Buttons deutlich größer als 48 px

**Modus 1 – X01**
- [ ] Startpunktzahl **101 bis 1001 in 100er-Schritten** (101, 201, 301 … 1001)
- [ ] **Single-Out oder Double-Out** vor dem Match wählbar (kein Double-In, kein Master-Out)
- [ ] **Eingabe pro Dart über ein großes Eingabefeld (Ziffernblock-Ersatz)** – siehe unten
- [ ] **Anzeige pro Spieler: 3 Felder mit den Darts der letzten Aufnahme** (z. B. `T20 | 20 | 1`).
      Die Felder bleiben sichtbar, bis der Spieler das nächste Mal dran ist, dann werden sie
      geleert und neu gefüllt.
- [ ] **Summe der Aufnahme:** Unter den 3 Feldern steht die Summe der Runde
      (z. B. `81`), bei Überwerfen „Bust“. Eingegeben wird immer jeder Dart einzeln, nie die Summe.
- [ ] Undo (letzten Dart zurücknehmen, auch über Spielerwechsel hinweg)
- [ ] Checkout-Vorschläge ab Rest ≤ 170 (bei Single-Out angepasst)
- [ ] Laufendes Spiel überlebt App-Neustart

**Modus 2 – Cricket (nur Standard-Variante)**
- [ ] Zielfelder: 20, 19, 18, 17, 16, 15 und Bull
- [ ] Treffer zählen als Markierungen: Single = 1, Double = 2, Triple = 3;
      äußeres Bull = 1, Bullseye = 2
- [ ] Ein Feld ist nach **3 Markierungen** für den Spieler geschlossen
- [ ] Weitere Treffer auf ein selbst geschlossenes Feld bringen **Punkte** (Feldwert × Multiplikator),
      solange mindestens ein Gegner das Feld noch offen hat
- [ ] Sind alle Spieler auf einem Feld geschlossen, zählt es für niemanden mehr
- [ ] Felder außerhalb von 15–20 und Bull zählen nicht
- [ ] **Sieg:** Wer alle 7 Felder geschlossen hat **und** mindestens gleich viele Punkte wie jeder
      Gegner hat, gewinnt das Leg
- [ ] Anzeige: Zielfelder in der Mitte, Markierungen je Spieler als `/`, `X`, `Ⓧ` (geschlossen),
      Punktestand je Spieler; geschlossene Felder (alle Spieler) ausgegraut
- [ ] Eingabe pro Dart, gleiche 3er-Anzeige wie bei X01, Undo

**Modus 3 – Turnier (X01 oder Cricket)**
- [ ] K.-o.-Turnierbaum, **max. 16 Spieler** (4 / 8 / 16 Plätze), Freilose, wenn weniger Spieler als Plätze da sind
- [ ] Turnier-Einstellungen einmal festlegen (Startpunktzahl, Single/Double-Out, Legs/Sets),
      gelten für alle Matches
- [ ] **Spieler manuell setzen:** Platz im Baum antippen → Spieler aus Liste wählen
      (kein Drag & Drop nötig)
- [ ] Optional: „Zufällig auffüllen“ für restliche Plätze
- [ ] Match aus dem Baum starten → X01-Zähler → Sieger rückt automatisch weiter
- [ ] Turnierbaum-Ansicht für Hoch- und Querformat
- [ ] **Ergebnis korrigieren:** falsch eingetragenes Match nachträglich ändern, Folgerunden
      passen sich an (bereits gespielte abhängige Matches werden zurückgesetzt, mit Warnung)
- [ ] **Turnier fortsetzen:** Turnier über mehrere Tage, Stand bleibt nach App-Neustart erhalten
- [x] **Gruppenphase** mit 3 bis 6 Spielern oder zwei Gruppen mit zusammen 6 bis 12, jeder gegen jeden, danach nur Tabelle
      (eine Gruppe), Finale oder Halbfinale
- [x] **Champions League** mit 5 bis 12 Spielern: eine Tabelle, jeder hat 2 Spiele gegen ausgeloste Gegner, danach Finale oder Halbfinale
- [x] **Startpunkte** für Halbfinale und Finale einzeln wählbar (X01)
- [x] **Turnier benennen** beim Anlegen oder später, sonst „Turnier vom …“
- [x] **Spiel um Platz 3** wahlweise, auch im K.-o.-Turnier (ab 4 Spielern)
- [ ] Alle Matches auf einem Gerät

**Daten & Veröffentlichung**
- [ ] **Spielverlauf:** Liste aller vergangenen Matches mit Ergebnis, antippen → Match-Statistik
- [ ] **Backup Export/Import** aller Daten als Datei (Gerätewechsel, Schutz vor Datenverlust,
      da alles nur lokal gespeichert ist)
- [ ] **Veröffentlichung über GitHub Pages** (HTTPS → am Handy installierbar und offline nutzbar)

**Statistik (pro Spieler, über alle Spiele)**

| Statistik | Berechnung |
|---|---|
| 3-Dart-Average | Geworfene Punkte ÷ Darts × 3 |
| First-9-Average | Average der ersten 9 Darts jedes Legs |
| Doppelquote (Checkout-%) | Getroffene Finish-Doubles ÷ Darts auf ein Finish-Double |
| Siegquote Matches | Gewonnene ÷ gespielte Matches |
| Siegquote Legs | Gewonnene ÷ gespielte Legs |
| Höchstes Finish | Größter ausgecheckter Rest |
| Höchste Aufnahme | Größte Punktzahl mit 3 Darts |
| Bestes Leg | Wenigste Darts für ein gewonnenes Leg |
| Darts pro Leg | Durchschnitt bei gewonnenen Legs |
| Score-Bereiche | Anzahl 60+, 100+, 140+, 180 |
| Turniersiege | Anzahl gewonnener Turniere |
| Cricket: MPR | Marks per Round = Markierungen ÷ Darts × 3 |

X01- und Cricket-Statistiken werden getrennt geführt. Doppelquote und Checkout-Statistiken
nur bei Double-Out-Spielen. Zusätzlich: Statistik je Match und Filter
„Gesamt / letzte 30 Tage / Einzelspiele / Turniere / pro Turnier“. Der Verlauf trennt Einzelspiele (oben)
und Turniere (unten), je Turnier gibt es eine Gesamtstatistik mit allen Spielern nebeneinander.

> **Wichtig für das Datenmodell:** Damit alle Statistiken (v. a. Doppelquote und First 9)
> nachträglich berechenbar sind, wird **jeder einzelne Dart** gespeichert
> (Spieler, Leg, Aufnahme-Nr., Segment, Multiplikator, Rest davor).
> Ein Dart zählt als **Doppelversuch**, wenn der Rest davor mit einem Double direkt
> auscheckbar war (gerade Zahl ≤ 40 oder 50) – so wird die Doppelquote automatisch
> ermittelt, ohne Nachfrage beim Spieler.

### 5.2 Design der Oberfläche

**Leitlinie:** klar, ruhig, funktional – im Stil einer nativen iOS-App. Die App soll sich auf dem
iPhone/iPad anfühlen wie eine Apple-App, nicht wie eine Webseite oder ein KI-Prototyp.

**Orientierung an Apple (Human Interface Guidelines)**
- Schrift: Systemschrift (`-apple-system` / SF Pro auf Apple-Geräten, Roboto auf Android) –
  keine Webfonts
- Große Titel oben links („Large Title“), darunter Inhalte
- Einstellungen und Listen als **gruppierte Listen** (abgerundete Blöcke auf grauem Hintergrund,
  wie in der iOS-Einstellungen-App)
- Auswahl wie Single/Double-Out, Legs/Sets, Startpunkte über **Segmented Controls**
  bzw. Auswahllisten statt eigener Spezial-Elemente
- Navigation: **Tab-Leiste unten** (z. B. Spielen · Turnier · Spieler · Statistik)
- Dialoge als **Bottom Sheets**, Bestätigungen (Abbrechen, Löschen) als iOS-typische Action Sheets
- Farben: iOS-Grau-/Weißtöne als Basis plus **drei Dartscheiben-Farben** als Akzente:

  | Farbe | Hell | Dunkel | Einsatz |
  |---|---|---|---|
  | Grün | `#1E8C5A` | `#34B27A` | Hauptakzent: aktiver Spieler, Hauptbuttons, **Double**-Button, Tab-Leiste aktiv |
  | Rot | `#D23F3A` | `#F0605A` | **Triple**-Button, Bust, Löschen/Abbrechen |
  | Sand/Gold | `#C9A15B` | `#D9B676` | Highlights: 180, Highfinish, Leg-/Matchgewinn, Turniersieger |

  Die Zuordnung Double = Grün, Triple = Rot greift die Farben der Ringe auf der Dartscheibe auf.
  Farbflächen sparsam einsetzen – Akzente statt bunter Hintergründe.
- Hell- und Dunkelmodus folgen der Systemeinstellung des Geräts, ein Knopf in der App schaltet um
- Dezente Übergänge (Sheet einfahren, Button-Druck), keine verspielten Animationen

**Spielbildschirm**
- Restpunktzahl des aktiven Spielers sehr groß, gut aus 2–3 m lesbar
- Übrige Spieler kompakt darüber/daneben, aktiver Spieler klar hervorgehoben
- 3er-Anzeige der letzten Aufnahme direkt am Spieler
- Eingabefeld füllt die untere Bildschirmhälfte, Daumen-erreichbar

**Bewusst vermeiden (wirkt schnell „KI-generiert“)**
- Farbverläufe (lila/blau), Neon, Glow-Effekte, Glasmorphismus-Überladung
- Emojis als Icons oder Deko
- Überall Karten mit Schatten, zu viele Rundungen und Farben gleichzeitig
- Marketing-Texte und Floskeln in der UI („Willkommen zu deinem ultimativen …“)
- Icons gemischter Stile – stattdessen **ein** schlichtes Linien-Icon-Set (z. B. Lucide)

**Texte in der App:** kurz, sachlich, deutsch („Neues Spiel“, „Revanche“, „Leg gewonnen“).

### 5.3 Später (nach MVP)

- [ ] **Bot (zurückgestellt):** zuerst X01-Bot mit Stärkestufen (zielt auf T20 bzw. Checkout-Weg,
      Treffer per Zufallsstreuung je Stufe), Cricket-Bot erst danach. Damit das später ohne Umbau
      geht, hat `Player` von Anfang an ein Feld `type: 'human' | 'bot'` und die Spiellogik
      unterscheidet nicht, ob ein Mensch oder Bot die Darts liefert.
- [ ] Doppel-K.-o. (Loser Bracket)
- [ ] Statistik-Verläufe als Diagramm
- [ ] Turnier als Bild teilen
- [ ] Weitere Modi (z. B. Around the Clock)
- [ ] Gastspieler ohne Profil
- [ ] Ton/Vibration

## 6. Entscheidungen

| Frage | Entscheidung |
|---|---|
| Spielmodi | X01, Cricket, Turnier |
| X01 Startpunkte | 101–1001 in 100er-Schritten |
| X01 Out-Regel | Single-Out oder Double-Out wählbar; kein Double-In / Master-Out |
| Cricket | Nur Standard-Variante (mit Punkten) |
| Turnier | X01 oder Cricket, K.-o.-Baum mit max. 16 Spielern, Gruppenphase mit 3–12 Spielern (bis 2 Gruppen) oder Champions League mit 5–12 Spielern |
| Spieler setzen | Antippen + Auswahl, kein Drag & Drop |
| Spieler-Setup | Anzahl wählbar, Reihenfolge manuell oder zufällig per Button |
| Format | Legs und Sets wählbar |
| Eingabe | Pro Dart über Segment-Buttons 1–20, Bull, Miss + Double/Triple-Vorwahl; 3 Anzeigefelder je Spieler |
| Spieleranzahl | 1–12 (X01, Cricket), Turnier bis 16 |
| Cricket-Sieg | Alle Felder zu **und** mindestens gleich viele Punkte |
| Spielablauf | Anwurf-Wechsel, Pause/Fortsetzen, Zusammenfassung + Revanche, Live-Average, Wake Lock |
| Daten | Spielverlauf, Backup Export/Import |
| Turnier-Extras | Ergebnis korrigieren, Turnier fortsetzen |
| Veröffentlichung | GitHub Pages im MVP |
| Design | iOS-Look (Systemschrift, gruppierte Listen, Tab-Leiste), Akzentfarben Grün/Rot/Sand, Hell/Dunkel nach Gerät, in der App umschaltbar |
| Zurückgestellt | Bot, Gastspieler, Ton/Vibration |
| Geräte | Jedes Match / Turnier auf einem Gerät |
| Spielerprofile | Dauerhaft gespeichert, mit Statistik |
| Bot | Zurückgestellt, Datenmodell aber vorbereitet |
| Aufgabenteilung | Offen – Start zunächst mit einem Claude Code |

## 7. Grobe Module / Architektur

```
src/
├─ logic/              # reine Logik, voll getestet
│  ├─ x01.ts           # Aufnahme auswerten (vorhanden)
│  ├─ cricket.ts       # Markierungen, Schließen, Punkte, Sieg
│  ├─ match.ts         # Legs/Sets, Spielerwechsel, Undo
│  ├─ checkout.ts      # Checkout-Vorschläge
│  ├─ bracket.ts       # Baum erzeugen, Spieler setzen, Freilose, Sieger weiterreichen
│  └─ stats.ts         # Statistiken aus gespeicherten Darts berechnen
├─ storage/            # IndexedDB: Spieler, Matches, Darts, Turniere + Backup-Export/Import
├─ components/         # UI-Bausteine (Dart-Eingabe, 3er-Anzeige, Scoreboard, Baum-Knoten)
└─ screens/            # Start, Spieler, Spiel, Turnier, Statistik, Einstellungen
```

**Datenmodell (final, Stand 25.12.2026)**

Verbindlich sind die Typen in [`src/logic/model.ts`](src/logic/model.ts): `Player`, `Match`,
`DartRecord`, `Tournament`, `BackupFile`.

**Grundsatz:** Die Darts sind die einzige Quelle. Rest, Legs, Sets und Statistik werden daraus
berechnet. Undo löscht den letzten Dart, danach wird neu gerechnet.

Änderungen gegenüber dem Entwurf:

| Punkt | Festlegung | Grund |
|---|---|---|
| Set-Nummer | `Dart` bekommt `setNo` | Leg 1 gibt es in jedem Set, die Leg-Nummer allein ist nicht eindeutig |
| Reihenfolge | Laufende Nummer `seq` je Match | Eindeutiger Schlüssel, einfaches Undo |
| Spieler löschen | Nur als gelöscht markiert (`deletedAt`) | Verlauf und Statistik der Gegner bleiben vollständig |
| Legs/Sets | Immer als „First to“ gespeichert | „Best of“ ist bei mehr als 2 Spielern nicht eindeutig |
| Rest davor | Bei Cricket `null` | Dort gibt es keinen Rest |
| Bust | Nur beim auslösenden Dart markiert | Frühere Darts müssen nicht nachträglich geändert werden |
| Miss | Segment 0, Multiplikator 1 | Eine einzige Schreibweise für „daneben“ |
| Turnierplätze | `empty`, `bye` oder Spieler | Freilos und noch nicht gesetzt sind unterscheidbar |
| Turnierkorrektur | Ändert `Match.winnerId`, Folgematches werden `aborted` | Baum und Statistik zeigen denselben Sieger |
| Statistik | Nur beendete Matches zählen | Abgebrochene Spiele verfälschen sonst die Werte |
| Statuswerte | Englisch (`running`, `paused`, `finished`, `aborted`) | Konvention aus `CLAUDE.md` |

## 8. Auftrag an Claude Code

1. `CLAUDE.md`, `HANDOFF.md` und diese Übersicht lesen
2. Datenmodell (Abschnitt 7) prüfen und finalisieren – **vor** allen anderen Modulen
3. Ablaufplan erstellen: Reihenfolge der Module, Abhängigkeiten, Meilensteine
   (Vorschlag: Datenmodell + Speicher → Spielerprofile → X01 (Logik + UI) →
   Statistik → Cricket → Turnierbaum → Backup + GitHub Pages)
4. Aus dem Plan GitHub-Issues ableiten (je Issue: Ziel, betroffene Dateien, Akzeptanzkriterien)
5. Issues so schneiden, dass sie bei Bedarf später auf zwei Entwickler aufteilbar sind
