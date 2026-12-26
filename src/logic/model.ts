// Datenmodell der App (verbindlich, siehe PROJEKTUEBERSICHT.md, Abschnitt 7).
// Nur Typen, keine Logik und keine UI-Abhängigkeiten.

import type { Dart } from './x01'

/** Bei jeder inkompatiblen Änderung erhöhen (IndexedDB-Version und Backup-Format). */
export const SCHEMA_VERSION = 1

export type Id = string // newId() aus src/storage/db.ts
export type Timestamp = number // Millisekunden seit 1970 (Date.now())

export interface Player {
  id: Id
  name: string
  type: 'human' | 'bot' // vorerst nur 'human'
  createdAt: Timestamp
  /** Gelöschte Spieler bleiben für Verlauf und Statistik der Gegner erhalten. */
  deletedAt: Timestamp | null
}

export type OutRule = 'single' | 'double'

export interface X01Config {
  mode: 'x01'
  startScore: number // 101, 201 … 1001
  outRule: OutRule
}

export interface CricketConfig {
  mode: 'cricket'
}

export type GameConfig = X01Config | CricketConfig

/** Immer als "First to" gespeichert. "Best of 5" wird im Setup zu 3 umgerechnet. */
export interface MatchFormat {
  legsToWinSet: number
  setsToWinMatch: number
}

export type MatchStatus = 'running' | 'paused' | 'finished' | 'aborted'

export interface Match {
  id: Id
  status: MatchStatus
  config: GameConfig
  format: MatchFormat
  /** In Wurfreihenfolge. Leg n (ab 0, über alle Sets gezählt) beginnt playerIds[n % Anzahl]. */
  playerIds: Id[]
  winnerId: Id | null
  /** true, wenn der Sieger im Turnier nachträglich von Hand geändert wurde. */
  winnerCorrected: boolean
  /** Nach dem Sieg spielen die übrigen um die weiteren Plätze. winnerId bleibt der erste Sieger. */
  playOn?: boolean
  tournamentId: Id | null
  createdAt: Timestamp
  finishedAt: Timestamp | null
}

/**
 * Ein geworfener Dart. Schlüssel: [matchId, seq].
 * Der Spielstand wird immer aus den Darts berechnet, nie separat gespeichert.
 * Undo löscht den Dart mit der höchsten seq.
 */
export interface DartRecord extends Dart {
  matchId: Id
  seq: number // fortlaufend im Match, ab 0
  playerId: Id
  setNo: number // ab 1
  legNo: number // ab 1, beginnt in jedem Set neu
  turnNo: number // Aufnahme des Spielers im Leg, ab 1
  dartNo: 1 | 2 | 3
  /** Rest vor diesem Dart, nur X01. Bei Cricket null. */
  restBefore: number | null
  /** Nur beim Dart, der überworfen hat. Die ganze Aufnahme zählt dann 0 Punkte. */
  bust: boolean
}

export type BracketSize = 4 | 8 | 16

export type BracketSlot =
  | { type: 'empty' }
  | { type: 'bye' }
  | { type: 'player'; playerId: Id }

/** Was nach der Gruppe kommt: nur die Tabelle, direkt das Finale oder Halbfinale und Finale. */
export type Playoff = 'none' | 'final' | 'semifinal'

export interface GroupPlan {
  playerIds: Id[] // 3 bis 6, in der Ligaphase 5 bis 12 in ausgeloster Reihenfolge
  /** Ein Eintrag je Paarung aus getGroupPairs() oder getLeaguePairs(), null = noch nicht gestartet. */
  matchIds: (Id | null)[]
  /** Entscheidungsleg, wenn die Tabelle Spieler nicht trennen kann. */
  deciderId: Id | null
}

export interface Group extends GroupPlan {
  format: MatchFormat
  /** Mit zwei Gruppen nicht 'none'. */
  playoff: Playoff
  /** Ligaphase wie in der Champions League: eine Tabelle, jeder hat 2 ausgeloste Gegner. Danach Finale oder Halbfinale. */
  league?: true
  /** Gruppe B. Fehlt, wenn alle in einer Gruppe spielen. */
  second?: GroupPlan
}

/** Höchstlänge beim Benennen eines Turniers. */
export const TOURNAMENT_NAME_LENGTH = 30

export interface Tournament {
  id: Id
  name: string
  /** Plätze im Turnierbaum. Nach einer Gruppe 0 (nur Tabelle), 2 (Finale) oder 4 (Halbfinale). */
  size: BracketSize | 0 | 2
  config: GameConfig
  /** Eigene Startpunkte bei X01. Fehlt ein Wert, gilt der aus config. Das Spiel um Platz 3 zählt zum Halbfinale. */
  startScores?: { semifinal?: number; final?: number }
  /** Für alle Matches außer denen der Gruppe. */
  format: MatchFormat
  /** Nur mit Gruppenphase. Die Plätze im Baum ergeben sich dann aus der Tabelle, slots bleibt leer. */
  group?: Group
  /** Match um Platz 3, null = noch nicht gestartet. Fehlt, wenn es nicht gespielt wird. */
  thirdPlace?: Id | null
  /** Plätze der ersten Runde, Länge = size. Platz 2i spielt gegen Platz 2i + 1. */
  slots: BracketSlot[]
  /**
   * rounds[r][i] = Match-ID oder null (noch nicht gestartet oder Freilos).
   * Paarungen späterer Runden ergeben sich aus den Siegern von rounds[r - 1].
   */
  rounds: (Id | null)[][]
  createdAt: Timestamp
}

export interface BackupFile {
  app: 'dartzaehler'
  schemaVersion: number
  exportedAt: Timestamp
  players: Player[]
  matches: Match[]
  darts: DartRecord[]
  tournaments: Tournament[]
}
