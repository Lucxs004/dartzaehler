# 🎯 Dartzähler-App – Kurzübersicht

Wir bauen einen eigenen Dartzähler als App fürs Handy und Tablet. Kostenlos, ohne Werbung,
ohne Account, funktioniert auch offline. Der Code ist offen auf GitHub (Open Source).

## Warum selbst bauen?

Es gibt viele Dart-Apps, aber keine, die alles zusammen kann:
- Zähler **und** Turnierbaum in einer App
- Spieler **selbst** in den Turnierbaum setzen
- Statistiken pro Spieler über alle Spiele
- komplett kostenlos und ohne Anmeldung

## Wie wird die App genutzt?

- Läuft auf **iPhone, iPad und Android** – am Computer nur zum Testen
- Man öffnet sie im Browser und legt sie per „Zum Home-Bildschirm“ als App ab
  (eine sogenannte **PWA**, kein App Store nötig)
- Alle Daten bleiben auf dem Gerät, ein Backup kann man als Datei exportieren

## Die drei Spielmodi

### 1. X01 (klassisch, z. B. 501)
- Start bei **101 bis 1001** (in 100er-Schritten)
- Vor dem Spiel wählbar: **Single-Out** (jedes Feld beendet) oder **Double-Out** (letzter Dart muss ein Double sein)
- Wer überwirft („Bust“), bleibt auf seinem alten Stand
- Ab 170 Rest zeigt die App **Checkout-Vorschläge**

### 2. Cricket
- Ziele: **20, 19, 18, 17, 16, 15 und Bull**
- Jedes Ziel muss **3-mal** getroffen werden (Double zählt doppelt, Triple dreifach), dann ist es „zu“
- Trifft man ein eigenes geschlossenes Feld, das der Gegner noch offen hat, gibt es **Punkte**
- Sieger: wer alle Felder zu hat **und** mindestens gleich viele Punkte

### 3. Turnier
- **K.-o.-System** für bis zu **16 Spieler** (gespielt wird X01)
- Man tippt einen Platz im Turnierbaum an und wählt den Spieler aus – oder lässt zufällig auffüllen
- Nach jedem Match rückt der Sieger automatisch weiter
- Turnier kann über mehrere Tage laufen, Ergebnisse lassen sich korrigieren

## Spiel einstellen

- 1 bis 12 Spieler, Reihenfolge durch Ziehen festlegen oder **zufällig** per Knopf
- Anzahl **Legs** und **Sets** wählbar
- Wer das Leg beginnt, wechselt automatisch

## Punkte eingeben

- Großes Tastenfeld mit **einer Taste pro Feld**: 1–20 und Bull
- Davor **Double** oder **Triple** antippen, sonst zählt Single – z. B. `Triple` → `20` = 60 Punkte
- Dazu **Miss** (daneben) und **Rückgängig**
- Jeder Spieler sieht seine **3 Darts der letzten Runde** (z. B. `T20 | 20 | 1`)

## Statistiken (pro Spieler)

- **Average** (Durchschnitt pro 3 Darts) und **First-9-Average** (erste 9 Darts eines Legs)
- **Doppelquote** – wird automatisch berechnet, ohne Nachfragen
- **Siegquote** (Matches und Legs), Turniersiege
- Höchstes Finish, höchste Aufnahme, bestes Leg, Anzahl 100+, 140+, 180
- Bei Cricket: **Marks pro Runde**
- Spielverlauf mit allen vergangenen Matches

## Weitere Funktionen

- Spiele **pausieren und später fortsetzen**
- Nach dem Spiel: **Zusammenfassung** und **Revanche** per Knopf
- Bildschirm bleibt während des Spiels an

## Design

- Schlicht und aufgeräumt im **Stil einer iPhone-App**
- Farben angelehnt an die Dartscheibe: **Grün** (Hauptfarbe, Double), **Rot** (Triple, Bust),
  **Sand/Gold** (Highlights wie 180 oder Sieg)
- Hell- oder Dunkelmodus je nach Handy-Einstellung

## Später vielleicht

- Bot als Gegner
- Gastspieler ohne Profil
- Weitere Spielmodi, Töne/Vibration

## Wie wir zusammenarbeiten

- Gemeinsames Projekt auf **GitHub**, jeder arbeitet mit seinem eigenen **Claude Code**
- Jeder arbeitet an eigenen Aufgaben (GitHub-Issues) auf einer eigenen Kopie (Branch)
  und reicht Änderungen als Vorschlag ein (Pull Request)
- In der Datei `HANDOFF.md` trägt jeder ein, was er gemacht hat – so wissen beide Claudes
  immer, wo das Projekt steht
- Die Regeln für Claude stehen in `CLAUDE.md`, der komplette Plan in `PROJEKTUEBERSICHT.md`

**Was du brauchst:** GitHub-Account, Claude Desktop-App (Bereich „Code“), Git und Node.js.
