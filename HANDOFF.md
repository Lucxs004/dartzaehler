# Übergabeprotokoll

Gemeinsames „Bautagebuch“ beider Entwickler bzw. ihrer Claudes.
**Neue Einträge immer OBEN einfügen, alte Einträge nicht verändern.**

Vorlage:

```
## JJJJ-MM-TT – Name (Branch: name/feature)
**Erledigt:**
**Entscheidungen:**
**Offen / Probleme:**
**Nächster Schritt:**
```

---

## 2026-12-26 – Lucas (Branch: claude/project-thread-l4ei9q)
**Erledigt:** Turnierstatistiken getrennt von den Einzelspielen. Im Tab „Statistik“ steht der Verlauf jetzt in zwei Listen,
oben „Einzelspiele“, unten „Turniere“. Ein Turnier öffnet seine Gesamtstatistik: alle Spieler nebeneinander, bester Average
links, darunter die Spiele. Die Spielerstatistik lässt sich auf „Einzelspiele“ oder „Alle Turniere“ filtern.
**Entscheidungen:** Beide Listen zeigen erst 5 Einträge, dann „Alle … anzeigen“. Spiele gelöschter Turniere zählen als
Einzelspiele. `rankByAverage` in `stats.ts` ist neu. `getX01Rows` und `getCricketRows` nehmen als dritten Parameter jetzt
`'player' | 'tournament' | 'match'` statt `single`. Die Tabelle steckt in `StatsTable`, auch für die Statistik nach dem Spiel.
Keine Änderung am Datenformat, ältere Turniere werden mit ausgewertet.
**Offen / Probleme:** Nur in der Browser-Emulation (Chromium) geprüft, nicht auf echten Geräten.
**Nächster Schritt:** Abnahme auf iPad und Handy (#19).

## 2026-12-26 – Lucas (Branch: claude/project-thread-dvu2bl)
**Erledigt:** Bei X01-Turnieren sind die Startpunkte für Halbfinale und Finale einzeln wählbar, in allen drei Turnierarten.
**Entscheidungen:** Neues optionales Feld `startScores` im Turnier. Fehlt ein Wert, gilt der des Turniers, alte Turniere und
Sicherungen laufen unverändert. Das Spiel um Platz 3 nimmt die Startpunkte des Halbfinales, bei „Nur Finale“ die der übrigen Spiele.
**Offen / Probleme:** Nur in der Browser-Emulation (Chromium) geprüft, nicht auf echten Geräten.
**Nächster Schritt:** Abnahme auf iPad und Handy (#19).

## 2026-12-26 – Lucas (Branch: claude/project-thread-dvu2bl)
**Erledigt:** Auch in der Champions League wählbar: „Nur Finale“ (Platz 1 gegen 2) oder „Mit Halbfinale“. Die Gruppenphase
hatte die Auswahl schon, sie ist jetzt klarer beschriftet, dazu steht darunter ein Satz, wer weiterkommt.
**Entscheidungen:** Bei „Nur Finale“ geht das Entscheidungsleg der Ligaphase um Platz 2 statt 4. Ein Gleichstand um Platz 3 und 4
wird dann ausgelost. Vorgabe in der Champions League bleibt das Halbfinale. Keine Änderung am Datenformat.
**Offen / Probleme:** Nur in der Browser-Emulation (Chromium) geprüft, nicht auf echten Geräten.
**Nächster Schritt:** Abnahme auf iPad und Handy (#19).

## 2026-12-26 – Lucas (Branch: claude/project-thread-z4uwfk)
**Erledigt:** Der Tab „Turnier“ öffnet direkt „Neues Turnier“. Dort und bei „Neues Spiel“ stehen in der freien Fläche die
letzten 3 offenen Turniere bzw. Spiele zum Fortsetzen, hochkant am Ende der Seite.
**Entscheidungen:** Weitere und beendete Turniere öffnet man über „Alle Turniere“ (`RecentTournaments`, ersetzt
`TournamentsScreen`). Offene Turnierspiele stehen nicht bei „Neues Spiel“, alle offenen Spiele weiter in der Statistik.
`getOpenMatches` in `match.ts` ist neu. Keine Änderung am Datenformat.
**Offen / Probleme:** Nur in der Browser-Emulation (Chromium) geprüft, nicht auf echten Geräten.
**Nächster Schritt:** Abnahme auf iPad und Handy (#19).

## 2026-12-26 – Lucas (Branch: claude/project-thread-dvu2bl)
**Erledigt:** Dritte Turnierart „Champions League“: 5 bis 12 Spieler in einer Tabelle, jeder hat 2 Spiele gegen ausgeloste
Gegner, die besten 4 spielen Halbfinale und Finale, wahlweise mit Spiel um Platz 3.
**Entscheidungen:** 2 Spiele je Spieler, weil 3 bei ungerader Spielerzahl nicht aufgehen (Lucas). Bei Gleichstand zählen Siege,
Leg-Differenz und gewonnene Legs, danach ein Entscheidungsleg nur um den letzten Platz im Halbfinale, sonst das Los.
Gespeichert als Gruppe mit dem neuen optionalen Feld `league`, `playerIds` in ausgeloster Reihenfolge, Paarungen aus
`getLeaguePairs`. `getTable` hat einen optionalen vierten Parameter `places`. Alte Daten und Sicherungen bleiben lesbar.
**Offen / Probleme:** Nur in der Browser-Emulation (Chromium) geprüft, nicht auf echten Geräten.
**Nächster Schritt:** Abnahme auf iPad und Handy (#19).

## 2026-12-26 – Lucas (Branch: claude/project-thread-z4uwfk)
**Erledigt:** Turniere lassen sich beim Anlegen benennen und jederzeit umbenennen (Name im Turnier antippen).
„Neuen Spieler hinzufügen“ gibt es auch im Turnier: in der Spielerliste der Gruppenphase, beim Belegen eines Platzes und
beim zufälligen Auffüllen, der neue Spieler ist gleich dabei. Der Tab „Spielen“ öffnet direkt „Neues Spiel“.
Offene Spiele setzt man oben im Tab „Statistik“ fort (`OpenGames`).
**Entscheidungen:** Ohne eigenen Namen bleibt „Turnier vom …“, belegte Namen bekommen die nächste freie Nummer
(`getFreeName` in `names.ts`). Turniernamen sind eindeutig, höchstens 30 Zeichen. Keine Änderung am Datenformat.
Die Startseite ohne Zwischenseite ist ein Versuch von Lucas, daher ein eigener Commit („Open game setup directly and resume open games from stats“),
rücknehmbar mit `git revert`. `PlayScreen` ist entfallen.
**Offen / Probleme:** Nur in der Browser-Emulation (Chromium) geprüft, nicht auf echten Geräten.
**Nächster Schritt:** Abnahme auf iPad und Handy (#19).

## 2026-12-25 – Lucas (Branch: claude/project-thread-q0g1ox)
**Erledigt:** Die Summe der Aufnahme steht mittig unter dem zweiten Dart. Bei der Revanche beginnt der Verlierer.
**Entscheidungen:** Bei mehr als 2 Spielern gilt die umgekehrte Platzierung, der Sieger wirft zuletzt
(`getRematchOrder` in `match.ts`). Sind nicht alle Plätze ausgespielt, zählen Sets, Legs und der Stand im letzten Leg. Handy quer unverändert:
Summe meist rechts neben den Darts.
**Offen / Probleme:** Nur in der Browser-Emulation (Chromium) geprüft, nicht auf echten Geräten.
**Nächster Schritt:** Abnahme auf iPad und Handy (#19).

## 2026-12-25 – Lucas (Branch: claude/project-thread-q0g1ox)
**Erledigt:** Nach dem Spiel (und beim Öffnen aus dem Verlauf) steht unter den Knöpfen die Statistik dieses Spiels, eine
Spalte je Spieler. Der Tab „Statistik“ zeigt wieder den zuletzt gewählten Spieler, auch nach einem Neustart der App.
**Entscheidungen:** Beschriftung und Format der Werte stehen für beide Stellen in `src/statsRows.ts`. Für ein einzelnes
Spiel entfallen „Matches“ und „Höchster Average in einem Spiel“. Die Auswahl steht in `localStorage` (`statsPlayer`), nicht
in der Sicherung. Die 180-Animation ist verschoben, die ersten Entwürfe haben Lucas nicht gefallen.
**Offen / Probleme:** Nur in der Browser-Emulation (Chromium) geprüft, nicht auf echten Geräten.
**Nächster Schritt:** Abnahme auf iPad und Handy (#19).

## 2026-12-25 – Lucas (Branch: claude/project-thread-q0g1ox)
**Erledigt:** Summe der Aufnahme steht unter den 3 Darts, die Kacheln haben feste Breite und bewegen sich beim Eintragen
nicht mehr. „Leg Ø“ klein über dem Namen, der bisherige Ø (ganzes Match) bleibt. Anzahl der Darts zählt je Leg.
Neues Spiel: „Neuen Spieler hinzufügen“ legt einen Spieler an und wählt ihn gleich aus. Der blaue, halb abgeschnittene
Rahmen nach dem Antippen (Fokusmarkierung des Browsers) ist weg.
**Entscheidungen:** Handy quer: Summe beim aktuellen Spieler und bei X01 (außer mit 3 Spielern) rechts neben den Darts,
für eine eigene Zeile fehlt die Höhe. Dort ab 5 Spielern bei X01 kein „Leg Ø“ in den kleinen Feldern. `PlayerState` hat zusätzlich `legPoints` und
`legDarts`, `formatAverage` nimmt jedes Objekt mit `points` und `darts`. Die Namenseingabe steckt in `PlayerForm`,
`newPlayer` in `db.ts`. Keine Änderung an gespeicherten Daten.
**Offen / Probleme:** Nur in der Browser-Emulation (Chromium) geprüft, den Rahmen bitte auf dem iPad testen.
**Nächster Schritt:** 180-Animation einbauen, sobald Lucas einen Entwurf gewählt hat.

## 2026-12-25 – Lucas (Branch: claude/project-thread-3nl5ft)
**Erledigt:** Gruppenphase mit bis zu 12 Spielern: eine Gruppe mit 3 bis 6 oder zwei Gruppen mit je 3 bis 6 Spielern.
Gruppen auslosen oder Spieler durch Ziehen zuteilen (`ReorderList`).
**Entscheidungen:** Bei zwei Gruppen Halbfinale über Kreuz (1. A gegen 2. B, 1. B gegen 2. A) oder direkt das Finale der
Gruppensieger, „Nur Tabelle“ entfällt. Die Gruppen spielen abwechselnd. Neu im Datenmodell: `Group.second` (optional,
gleiche Schema-Version, alte Turniere und Sicherungen laufen weiter). `TournamentState` hat `groups` statt `group`, `table`
und `decider`. Die Spielpläne in `group.ts` nicht umsortieren, gespeicherte Turniere hängen an der Reihenfolge.
**Offen / Probleme:** Nur in der Browser-Emulation (Chromium) geprüft, nicht auf echten Geräten.
**Nächster Schritt:** Abnahme auf iPad und Handy (#19), Datensicherung dort testen (#18).

## 2026-12-25 – Lucas (Branch: claude/project-thread-3nl5ft)
**Erledigt:** Neues Spiel: Spieler werden nur noch ausgewählt, die Wurfreihenfolge ändert man durch Gedrückthalten und
Ziehen (`ReorderList`). Bis zu 12 Spieler bei X01 und Cricket, ab 9 scrollen die Spielerfelder seitlich zum aktiven Spieler
und von Hand. Cricket am Handy scrollt seitlich, statt die Dart-Kacheln auszublenden. Statistik: höchster Average eines
einzelnen Spiels bei X01 und Cricket.
**Entscheidungen:** Neu ausgewählte Spieler stehen alphabetisch, eine von Hand geänderte Reihenfolge bleibt erhalten.
Beim Ziehen ändert sich die Liste erst beim Loslassen, weil iOS die Berührung verliert, wenn die Zeile im DOM umzieht.
Die ersten 8 Spielerfelder bei X01 stehen wie bisher, 9 bis 12 rechts daneben. `X01Stats` hat zusätzlich `bestAverage`,
`CricketStats` `bestMarksPerRound`. Keine Änderung an gespeicherten Daten.
**Offen / Probleme:** Nur in der Browser-Emulation (Chromium) geprüft, das Ziehen bitte auf dem iPad testen.
**Nächster Schritt:** Turnier bis 12 Spieler mit zwei Gruppen.

## 2026-12-25 – Lucas (Branch: claude/project-thread-9qgjss)
**Erledigt:** Knopf für Hell- und Dunkelmodus auf den vier Hauptseiten und im Spiel. Averages mit zwei Nachkommastellen,
in der Statistik mit Ø. Matches und Legs dort als „5 von 8 gewonnen · 63 %“.
**Entscheidungen:** Die Wahl steht in `localStorage` (`theme`), nicht in der Datenbank oder Sicherung. Ohne eigene Wahl,
oder wenn sie zum Gerät passt, gilt die Geräteeinstellung. Farben hängen jetzt an `data-theme` am `html`-Element statt an
`prefers-color-scheme`. `X01Stats` und `CricketStats` haben zusätzlich `matchWins` und `legWins`.
**Offen / Probleme:** Nur in der Browser-Emulation (Chromium) geprüft, nicht auf echten Geräten.
**Nächster Schritt:** Abnahme auf iPad und Handy (#19), Datensicherung dort testen (#18).

## 2026-12-25 – Lucas (Branch: claude/project-thread-90d4el)
**Erledigt:** Die Zahlentasten bei Cricket stehen jetzt aufsteigend von 15 bis 20, danach folgt Bull.
**Entscheidungen:** Nur das Eingabefeld ist geändert (`DartPad`). Die Tafel zeigt weiterhin 20 bis 15 und Bull.
**Offen / Probleme:** Nur in der Browser-Emulation (Chromium) geprüft, nicht auf echten Geräten.
**Nächster Schritt:** Abnahme auf iPad und Handy (#19), Datensicherung dort testen (#18).

## 2026-12-25 – Lucas (Branch: claude/project-thread-dto6ot)
**Erledigt:** Die Spielerfelder der Cricket-Tafel zeigen jetzt wie bei X01 die letzten 3 Darts als graue Kacheln,
die Marks der Aufnahme und den Ø-Average (Marks pro Runde).
**Entscheidungen:** Der Inhalt eines Spielerfelds steht nur noch einmal in `GameScreen` (`card`), X01 und Cricket nutzen
ihn gemeinsam. Bei Cricket richten sich die Größen nach der Spaltenbreite (Container Queries). In sehr schmalen Spalten
(Handy ab etwa 5 Spielern) entfallen die Kacheln, Marks und Ø bleiben. Keine Änderung an Logik oder Daten.
**Offen / Probleme:** Nur in der Browser-Emulation (Chromium) geprüft, nicht auf echten Geräten.
**Nächster Schritt:** Abnahme auf iPad und Handy (#19), Datensicherung dort testen (#18).

## 2026-12-25 – Lucas (Branch: lucas/app-name)
**Erledigt:** Die App heißt vorerst „Dart Counter“ (Titel, Home-Bildschirm, Name der Sicherungsdatei).
**Entscheidungen:** Repo, Adresse, Datenbank und die Kennung `app: 'dartzaehler'` in Sicherungen bleiben, damit
vorhandene Daten und Sicherungen weiter funktionieren. Bitte nicht umbenennen.
**Offen / Probleme:** Keine.
**Nächster Schritt:** Abnahme auf iPad und Handy (#19), Datensicherung dort testen (#18).

## 2026-12-25 – Lucas (Branch: lucas/group-phase)
**Erledigt:** Gruppenphase mit 3 oder 4 Spielern (Tabelle, wahlweise Finale oder Halbfinale) und Spiel um Platz 3,
auch im K.-o.-Turnier.
**Entscheidungen:** Tabelle nach Siegen, Leg-Differenz, direktem Vergleich, sonst ein Entscheidungsleg aller Gleichauf.
Neu im Datenmodell, beides optional, daher gleiche Schema-Version: `Tournament.group`, `Tournament.thirdPlace`.
Der ganze Ablauf steht in `src/logic/tournament.ts` (`getTournamentState`, `startMatch`, `removeMatches`, `getFollowing`,
`correctWinner`). In `bracket.ts` sind `resetFollowing`, `hasFollowing` und `correctWinner` dafür entfallen.
`GameSettings` ist geteilt: Legs und Sets stehen jetzt in `FormatSettings`.
**Offen / Probleme:** Auf echten Geräten noch nicht getestet.
**Nächster Schritt:** Abnahme auf iPad und Handy (#19), Datensicherung dort testen (#18).

## 2026-12-25 – Lucas (Branch: lucas/cricket-ipad)
**Erledigt:** Cricket zeigt auf allen Geräten nur noch Tasten für 20 bis 15, Bull und Miss. Am iPad quer ist die Tafel
breiter und das Eingabefeld hat größere Tasten.
**Entscheidungen:** Nach Lucas' Freigabe des Entwurfs. Die Zeile „Marks“ unter der Tafel ist entfallen, die Marks der
Aufnahme stehen beim aktuellen Spieler. Plan der Gruppenphase ist freigegeben: eine Gruppe, danach nur Tabelle,
Finale oder Halbfinale, dazu wahlweise Spiel um Platz 3. Zwei Gruppen entfallen, Lucas rechnet mit höchstens 4 Spielern.
**Offen / Probleme:** Keine.
**Nächster Schritt:** Entwurf der Gruppenphase, danach umsetzen.

## 2026-12-25 – Lucas (Branch: lucas/logo)
**Erledigt:** Neues Logo mit goldenem Dartpfeil für Home-Bildschirm und Browser-Tab.
**Entscheidungen:** Von Lucas als Variante B gewählt. Quelle ist `public/favicon.svg`, die PNGs sind daraus erzeugt.
**Offen / Probleme:** iOS übernimmt das Logo in der Regel erst nach Löschen und erneutem Hinzufügen der App. Vorher Daten sichern.
**Nächster Schritt:** iPad-Cricket und Gruppenphase nach Rückmeldung.

## 2026-12-25 – Lucas (Branch: lucas/cricket-pad)
**Erledigt:** Cricket am Handy: nur noch Tasten für 20 bis 15, Bull und Miss, dazu eine höhere Tafel mit
kleineren Zahlen und durchgehenden Zeilenlinien.
**Entscheidungen:** Von Lucas als Variante B gewählt. Würfe auf andere Zahlen werden als Miss eingegeben.
`DartPad` hat dafür die Prop `cricketOnly`, `GameScreen` setzt sie nur am Handy.
**Offen / Probleme:** Für das iPad liegt ein Entwurf bei Lucas, dort gilt bis zur Freigabe das volle Eingabefeld.
**Nächster Schritt:** iPad-Cricket, Logo und Gruppenphase nach Rückmeldung.

## 2026-12-25 – Lucas (Branch: lucas/tournament)
**Erledigt:** Issues #16 und #17: K.-o.-Turnier anlegen, durchspielen, Sieger korrigieren, fortsetzen, löschen.
Turniersiege und Turnierfilter in der Statistik.
**Entscheidungen:** Turniere gehen nach Lucas' Freigabe des Entwurfs auch mit Cricket (`Tournament.config: GameConfig`).
`Tournament.status`, `winnerId` und `finishedAt` sind entfallen, der Sieger ergibt sich aus dem Baum.
Neu in `bracket.ts`: `isPlayable`, `correctWinner`, `hasFollowing`. Baut schon ein Spiel auf einem Ergebnis auf,
lässt es sich nur über den Baum korrigieren. Beim Löschen eines Turniers bleiben die Spiele im Verlauf.
Die Spieleinstellungen stehen jetzt in `GameSettings`, gemeinsam für Spiel und Turnier.
**Offen / Probleme:** Gruppenphase und Spiel um Platz 3 sind als Plan bei Lucas zur Freigabe.
**Nächster Schritt:** Cricket am Handy und Logo nach Auswahl, danach Entwurf der Gruppenphase.

## 2026-12-25 – Lucas (Branch: lucas/average-cards)
**Erledigt:** Der Ø-Average steht jetzt auch am Handy in jedem Spielerfeld, hochkant und quer.
**Entscheidungen:** Er steht rechts unter den Legs, bei schmalen Karten und dreistelligem Average in eigener Zeile.
**Offen / Probleme:** Cricket am Handy hochkant gefällt Lucas noch nicht, dafür gibt es zuerst Entwürfe.
**Nächster Schritt:** Cricket-Layout am Handy nach Auswahl, K.-o.-Turnier (#16, #17) auf `lucas/tournament`.

## 2026-12-25 – Lucas (Branch: lucas/phone-landscape)
**Erledigt:** Spielbildschirm auf dem Handy im Querformat (844 × 390 und 667 × 375) passt jetzt ohne Scrollen.
**Entscheidungen:** Das zweispaltige Layout gilt quer schon ab 640 px Breite, bei höchstens 500 px Höhe ist alles flacher.
**Offen / Probleme:** Auf echten Handys noch nicht geprüft (#19).
**Nächster Schritt:** Logo mit Dartpfeil nach Auswahl, Issue #16 nach Freigabe des Entwurfs.

## 2026-12-25 – Lucas (Branch: lucas/game-layout)
**Erledigt:** Issue #38: Spielbildschirm nach dem von Lucas freigegebenen Entwurf umgebaut. Oben die Spieler, darunter
nach einer Trennlinie der aktuelle Spieler. Average als Ø-Feld, Checkout im Kasten, graue Kachel je Dart.
**Entscheidungen:** Cricket: Zielfelder groß am linken Rand, die Zeile „Marks“ zeigt nur die Summe, der aktuelle Spieler steht kleiner.
Hochformat: Average nur beim aktuellen Spieler, ab 5 Spielern ohne Dart-Kacheln in den Karten.
**Offen / Probleme:** Rückmeldung vom echten iPad steht aus.
**Nächster Schritt:** Issue #16, vorher Entwurf für die Turnieransicht abstimmen.

## 2026-12-25 – Lucas (Branch: lucas/backup)
**Erledigt:** Issue #18: Daten als JSON-Datei sichern und wieder einspielen, im Tab „Spieler“ unten.
**Entscheidungen:** Kein eigener Einstellungsbildschirm, dafür `BackupSection`. Der Import ersetzt alles in einer Transaktion.
Er prüft vorher, ob sich jedes Match aus seinen Darts nachspielen lässt.
**Offen / Probleme:** Teilen-Menü und Dateiauswahl sind auf echten Geräten noch nicht geprüft, #18 bleibt bis dahin offen.
**Nächster Schritt:** Layout des Spielbildschirms nach Freigabe, danach Issue #16.

## 2026-12-25 – Lucas (Branch: lucas/ipad-feedback)
**Erledigt:** Rückmeldung vom iPad: Spieleranzahl zuerst wählen, um die weiteren Plätze weiterspielen,
Spiele verwerfen, Bull gold, Miss schwarz.
**Entscheidungen:** `MatchState.winnerId` ist ersetzt durch `places` (Reihenfolge der Fertigen), `over` und `legWinners`.
Neues optionales Feld `Match.playOn`. `Match.winnerId` bleibt der erste Sieger, nur er bekommt Match- und Leg-Sieg in der Statistik.
Würfe beim Spiel um die Plätze zählen für Average und Checkout-Quote.
Verwerfen löscht Match und Darts endgültig (`deleteMatch`), auch über „Beenden“ im laufenden Spiel statt bisher Status `aborted`.
**Offen / Probleme:** Das neue Layout des Spielbildschirms wird erst als Entwurf mit Lucas abgestimmt.
**Nächster Schritt:** Layout nach Freigabe umsetzen, danach Issue #16.

## 2026-12-25 – Lucas (Branch: lucas/bracket-logic)
**Erledigt:** Issue #15: Turnierbaum in `src/logic/bracket.ts` (Freilose, zufälliges Auffüllen, Weiterrücken, Korrektur).
**Entscheidungen:** Der Baum wird aus Plätzen und Match-Ergebnissen berechnet, Sieger werden nicht doppelt gespeichert.
**Offen / Probleme:** Ein Baum braucht mindestens halb so viele Spieler wie Plätze, sonst träfen zwei Freilose aufeinander.
**Nächster Schritt:** Issues #16 und #17.

## 2026-12-25 – Lucas (Branch: lucas/cricket)
**Erledigt:** Issues #13 und #14: Cricket mit Tafel, Undo, Revanche und eigener Statistik (Marks pro Runde).
**Entscheidungen:** Die Rundensumme zeigt bei Cricket die Marks (Vorgabe von Lucas), Punkte gehen in die Gesamtpunktzahl.
Treffer auf ein bei allen geschlossenes Feld zählen nicht als Mark. `PlayerState.points` enthält bei Cricket die Marks.
**Offen / Probleme:** Cricket ist auf einem echten iPad noch nicht geprüft.
**Nächster Schritt:** Meilenstein 5, Issue #15.

## 2026-12-25 – Lucas (Branch: lucas/stats-screen)
**Erledigt:** Issue #12: Statistik pro Spieler (gesamt oder letzte 30 Tage) und Spielverlauf, quer nebeneinander.
**Entscheidungen:** Antippen im Verlauf öffnet dieselbe Zusammenfassung wie nach dem Match.
**Offen / Probleme:** Filter „pro Turnier“ folgt mit #17, Cricket-Werte mit #14.
**Nächster Schritt:** Meilenstein 4, Issues #13 und #14.

## 2026-12-25 – Lucas (Branch: lucas/pad-design)
**Erledigt:** Eingabefeld nach Rückmeldung vom iPad: Double dauerhaft grün, Triple dauerhaft rot, kräftigere Rahmen.
Issue #3 ist geschlossen, Installation und Offline-Start laufen auf dem iPad.
**Entscheidungen:** Bei aktiver Vorwahl bekommen die Zahlenfelder den Rand in deren Farbe.
**Offen / Probleme:** –
**Nächster Schritt:** Issue #12.

## 2026-12-25 – Lucas (Branch: lucas/x01-stats)
**Erledigt:** Issue #11: X01-Statistik in `src/logic/stats.ts` mit 7 Tests. Testhilfen liegen in `src/logic/testUtils.ts`.
**Entscheidungen:** Jede Aufnahme zählt in genau einem Bereich (60–99, 100–139, 140–179, 180). Zeitraum und Turnier filtert
der Aufrufer über die übergebenen Spiele. Turniersiege folgen mit Issue #17.
**Offen / Probleme:** –
**Nächster Schritt:** Issue #12.

## 2026-12-25 – Lucas (Branch: lucas/ipad-landscape)
**Erledigt:** Issue #28: Layout für iPad im Querformat. Spielstand links, Eingabefeld rechts, Setup zweispaltig.
**Entscheidungen:** Hauptgerät ist ein iPad im Querformat (Vorgabe von Lucas, steht jetzt in `CLAUDE.md`). Das Eingabefeld hat
überall 5 Spalten, damit die Tasten auf jedem Gerät gleich liegen.
**Offen / Probleme:** Auf einem echten iPad noch nicht geprüft.
**Nächster Schritt:** Meilenstein 3, Issues #11 und #12.

## 2026-12-25 – Lucas (Branch: lucas/match-summary)
**Erledigt:** Issue #10: Pausieren, Beenden mit Rückfrage, Zusammenfassung, Revanche, Siegdart zurücknehmen.
**Entscheidungen:** „Beenden“ setzt das Match auf `aborted`, es zählt nicht für die Statistik.
**Offen / Probleme:** –
**Nächster Schritt:** Layout für iPad im Querformat, danach Meilenstein 3.

## 2026-12-25 – Lucas (Branch: lucas/x01-game)
**Erledigt:** Issues #7, #8 und #9: X01 ist spielbar (Setup, Eingabefeld, Summe der Runde, Spielbildschirm). Im Browser mit
1, 2 und 8 Spielern geprüft, in 375 × 812, 375 × 667 und 1180 × 820.
**Entscheidungen:** Wurfreihenfolge = Reihenfolge beim Antippen, dazu ein Knopf für Zufall. Jeder Dart wird sofort gespeichert.
**Offen / Probleme:** Auf sehr kleinen Handys (375 × 667) muss man bei 8 Spielern leicht scrollen (46 px).
Wake Lock ist nur auf echten Geräten prüfbar (Issue #19).
**Nächster Schritt:** Issue #10.

## 2026-12-25 – Lucas (Branch: lucas/match-logic)
**Erledigt:** Issues #5 und #6: Spielstand (`match.ts`) und Checkout-Vorschläge (`checkout.ts`) mit 14 Tests.
**Entscheidungen:** `getMatchState()` rechnet bei jedem Dart das ganze Match neu, dadurch braucht Undo keine eigene Logik.
Checkouts werden gesucht statt als Tabelle gepflegt; die Gewichte in `checkout.ts` steuern nur, welcher Weg zuerst kommt.
**Offen / Probleme:** Cricket wirft in `getMatchState()` noch einen Fehler (Issue #13).
**Nächster Schritt:** Issues #7 bis #9.

## 2026-12-25 – Lucas (Branch: lucas/player-profiles)
**Erledigt:** Issue #4: Spieler anlegen, umbenennen und löschen. Bottom Sheet in `src/components/Sheet.tsx`.
**Entscheidungen:** IDs kommen aus `newId()` in `src/storage/db.ts`, weil `crypto.randomUUID()` ohne HTTPS fehlt
(WLAN-Test am Handy). Rückfragen nutzen dasselbe Sheet, kein eigener Baustein.
**Offen / Probleme:** Installation und Offline-Start auf echten Geräten prüfen (Issue #3).
**Nächster Schritt:** Meilenstein 2, Issues #5, #6 und #8.

## 2026-12-25 – Lucas (Branch: lucas/design)
**Erledigt:** Issue #2: iOS-Farben mit Hell/Dunkel, Tab-Leiste, Platzhalter-Spiel im neuen Stil. Geprüft im Browser in
375 × 812 (hell) und 1180 × 820 (dunkel).
**Entscheidungen:** Neues Paket `lucide-react` (Icons). Kein Router, der aktive Tab steht im State von `App.tsx`.
Bausteine entstehen erst dort, wo sie gebraucht werden: Bottom Sheet und Rückfrage in #4, Segmented Control in #7.
**Offen / Probleme:** –
**Nächster Schritt:** Issue #4.

## 2026-12-25 – Lucas (Branch: lucas/storage)
**Erledigt:** Issue #1: IndexedDB-Speicher in `src/storage/db.ts` mit 5 Tests.
**Entscheidungen:** Eine Datei statt vier, weil pro Store nur Lesen und Schreiben nötig ist. Neue Pakete: `idb`
(Promises für IndexedDB) und `fake-indexeddb` (nur für Tests). `getPlayers()` liefert auch gelöschte Spieler.
**Offen / Probleme:** –
**Nächster Schritt:** Issue #2, danach #4.

## 2026-12-25 – Lucas (Branch: lucas/ci-pages)
**Erledigt:** Issue #3: GitHub Actions prüft jeden PR (Test, Lint, Build) und veröffentlicht `main` auf GitHub Pages.
**Entscheidungen:** Die App liegt überall unter `/dartzaehler/`, auch lokal. `npm audit fix` hat `cross-spawn` aktualisiert.
**Offen / Probleme:** 4 mittlere Meldungen von `npm audit` bleiben (`glob`/`minimatch` über `vite-plugin-pwa`, nur
Entwicklungspakete). Die Behebung würde `vite-plugin-pwa` auf 1.1.0 zurückstufen. Installation und Offline-Start auf
echten Geräten sind noch nicht geprüft.
**Nächster Schritt:** Issues #1 und #2.

## 2026-12-25 – Lucas (Branch: lucas/datenmodell-ablaufplan)
**Erledigt:** Git-Repo angelegt. Abschnitt 8 der `PROJEKTUEBERSICHT.md` abgearbeitet: Datenmodell final in
`src/logic/model.ts`, Reihenfolge und Meilensteine in `ABLAUFPLAN.md`, 19 GitHub-Issues angelegt.
**Entscheidungen:** Änderungen am Datenmodell siehe Tabelle in Abschnitt 7. Neue Anforderung: Nach jeder
Aufnahme wird die Summe der Runde angezeigt. GitHub Pages wurde nach vorn gezogen (HTTPS nötig für Tests am Handy).
**Offen / Probleme:** `npm audit` meldet 5 Schwachstellen, nur in Entwicklungspaketen (siehe Issue #3).
**Nächster Schritt:** Issues #1, #2 und #3.

## 2026-12-25 – Lucas (Planung, kein Code)
**Erledigt:** Funktionsumfang final geplant, festgehalten in `PROJEKTUEBERSICHT.md`
(Modi X01 101–1001 / Cricket Standard / Turnier K.-o. bis 16, Eingabefeld, Statistiken, Design).
Design- und Farbregeln in `CLAUDE.md` ergänzt.
**Entscheidungen:** siehe `PROJEKTUEBERSICHT.md`, Abschnitt 6. Bot zurückgestellt, Datenmodell aber
mit `Player.type` vorbereitet. Jeder einzelne Dart wird gespeichert (Grundlage für Statistik).
**Offen / Probleme:** `src/App.tsx` und `src/index.css` sind nur Platzhalter (alter dunkler Stil) –
werden durch das neue Design ersetzt.
**Nächster Schritt:** Abschnitt 8 der `PROJEKTUEBERSICHT.md` abarbeiten: Datenmodell finalisieren,
Ablaufplan erstellen, GitHub-Issues anlegen.

## 2026-11-27 – Lucas (Branch: main, Grundgerüst)
**Erledigt:** Projekt aufgesetzt (Vite + React + TS + PWA), X01-Logik mit Double-Out und Bust-Erkennung
in `src/logic/x01.ts`, 7 Tests grün, minimale Eingabe-UI für 1 Spieler / 501, PWA-Icons, Mobile-Regeln in `CLAUDE.md`.
**Entscheidungen:** PWA statt nativer App; nur Handy/Tablet, PC nur zum Testen; Double-Out als Standard.
**Offen / Probleme:** Mehrere Spieler, Undo, Spielstand speichern, Checkout-Vorschläge, Statistik fehlen.
**Nächster Schritt:** Aufgaben als GitHub-Issues anlegen und aufteilen.
