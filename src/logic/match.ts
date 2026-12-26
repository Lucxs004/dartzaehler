// Spielstand eines Matches, immer komplett aus den geworfenen Darts berechnet.

import { applyCricketDart, hasWonCricket, newCricketState, type CricketState } from './cricket'
import type { DartRecord, Id, Match } from './model'
import { applyTurn, dartValue, type Dart } from './x01'

export interface PlayerState {
  id: Id
  rest: number // nur X01
  cricket: CricketState // nur Cricket
  legs: number // im laufenden Set
  sets: number
  turnNo: number // laufende oder letzte Aufnahme im Leg, 0 = noch keine
  /** Letzte Aufnahme; bei mehreren Spielern leer, sobald der Spieler wieder dran ist. */
  turn: Dart[]
  turnSum: number // Punkte (0 bei Bust), bei Cricket Marks
  bust: boolean
  points: number // Summe aller abgeschlossenen Aufnahmen im Match, bei Cricket Marks
  darts: number
  legPoints: number // wie points, nur im laufenden Leg
  legDarts: number
  highestTurn: number
}

export interface MatchState {
  players: PlayerState[]
  active: number // Index in players
  setNo: number
  legNo: number
  /** true, wenn der nächste Dart eine neue Aufnahme beginnt. */
  newTurn: boolean
  /** Spieler in der Reihenfolge, in der sie das Match beendet haben. */
  places: Id[]
  /** true, wenn nichts mehr zu werfen ist. */
  over: boolean
  /** Sieger je Leg. Wer beim Spiel um die Plätze später fertig wird, zählt nicht. */
  legWinners: Id[]
}

/** Durchschnitt pro 3 Darts, z. B. "60,43". Bei Cricket sind das die Marks pro Runde. */
export const formatAverage = ({ points, darts }: Pick<PlayerState, 'points' | 'darts'>) =>
  darts ? ((points / darts) * 3).toFixed(2).replace('.', ',') : '–'

const sum = (darts: Dart[]) => darts.reduce((total, d) => total + dartValue(d), 0)

export function getMatchState(match: Match, darts: Dart[]): MatchState {
  const { config } = match
  const startScore = config.mode === 'x01' ? config.startScore : 0
  const count = match.playerIds.length

  const players = match.playerIds.map(
    (id): PlayerState => ({ id, rest: startScore, cricket: newCricketState(), legs: 0, sets: 0, turnNo: 0, turn: [], turnSum: 0, bust: false, points: 0, darts: 0, legPoints: 0, legDarts: 0, highestTurn: 0 }),
  )
  const state: MatchState = { players, active: 0, setNo: 1, legNo: 1, newTurn: true, places: [], over: false, legWinners: [] }
  const placesNeeded = match.playOn ? count - 1 : 1
  const isPlaced = (p: PlayerState) => state.places.includes(p.id)
  let legContinues = false // Sieger ist raus, die übrigen spielen das Leg zu Ende
  let turnStart = startScore

  for (const dart of darts) {
    if (state.over) throw new Error('Match ist schon beendet')
    const p = players[state.active]
    if (state.newTurn) {
      p.turn = []
      p.turnSum = 0
      p.turnNo++
      turnStart = p.rest
    }

    p.turn = [...p.turn, dart]
    let won: boolean
    if (config.mode === 'x01') {
      const result = applyTurn(turnStart, p.turn, config.outRule === 'double')
      won = result.won
      p.rest = result.newScore
      p.bust = result.bust
      p.turnSum = result.bust ? 0 : sum(p.turn)
    } else {
      const opponents = players.filter((q) => q !== p && !isPlaced(q)).map((q) => q.cricket)
      p.turnSum += applyCricketDart(p.cricket, opponents, dart)
      won = hasWonCricket(p.cricket, opponents)
    }
    state.newTurn = p.bust || won || p.turn.length === 3
    if (!state.newTurn) continue
    p.points += p.turnSum
    p.darts += p.turn.length
    p.legPoints += p.turnSum
    p.legDarts += p.turn.length
    p.highestTurn = Math.max(p.highestTurn, p.turnSum)

    if (won) {
      if (!legContinues) state.legWinners.push(p.id)
      p.legs++
      const setWon = p.legs === match.format.legsToWinSet
      if (setWon) p.sets++
      legContinues = p.sets === match.format.setsToWinMatch
      if (legContinues) {
        state.places.push(p.id)
        state.over = state.places.length >= placesNeeded
        if (state.over) continue
        state.active++
      } else {
        state.legNo++
        if (setWon) {
          for (const q of players) q.legs = 0
          state.setNo++
          state.legNo = 1
        }
        for (const q of players.filter((q) => !isPlaced(q))) {
          q.rest = startScore
          q.cricket = newCricketState()
          q.turnNo = 0
          q.legPoints = 0
          q.legDarts = 0
        }
        state.active = state.legWinners.length
      }
    } else {
      state.active++
    }
    state.active %= count
    while (isPlaced(players[state.active])) state.active = (state.active + 1) % count

    if (count > 1) Object.assign(players[state.active], { turn: [], turnSum: 0, bust: false })
  }
  return state
}

/**
 * Wurfreihenfolge der Revanche: umgekehrte Platzierung, der Letzte beginnt und der Sieger wirft zuletzt.
 * Sind nicht alle Plätze ausgespielt, zählen Sets, Legs und der Stand im letzten Leg.
 */
export function getRematchOrder({ players, places }: MatchState): Id[] {
  const unplaced = players
    .filter((p) => !places.includes(p.id))
    .reverse()
    .sort((a, b) => a.sets - b.sets || a.legs - b.legs || b.rest - a.rest || a.cricket.score - b.cricket.score)
  return [...unplaced.map((p) => p.id), ...[...places].reverse()]
}

/** Baut den Datensatz für den nächsten Dart. `darts` sind alle bisherigen Darts des Matches. */
export function createDartRecord(match: Match, darts: Dart[], dart: Dart): DartRecord {
  const before = getMatchState(match, darts)
  const p = before.players[before.active]
  const after = getMatchState(match, [...darts, dart]).players[before.active]
  return {
    ...dart,
    matchId: match.id,
    seq: darts.length,
    playerId: p.id,
    setNo: before.setNo,
    legNo: before.legNo,
    turnNo: before.newTurn ? p.turnNo + 1 : p.turnNo,
    dartNo: (before.newTurn ? 1 : p.turn.length + 1) as DartRecord['dartNo'],
    restBefore: match.config.mode === 'x01' ? p.rest : null,
    bust: after.bust,
  }
}

/** Laufende und pausierte Matches, neueste zuerst. */
export const getOpenMatches = (matches: Match[]): Match[] =>
  matches.filter((m) => m.status === 'running' || m.status === 'paused').sort((a, b) => b.createdAt - a.createdAt)
