// Spielstand eines Matches, immer komplett aus den geworfenen Darts berechnet.

import type { DartRecord, Id, Match } from './model'
import { applyTurn, dartValue, type Dart } from './x01'

export interface PlayerState {
  id: Id
  rest: number
  legs: number // im laufenden Set
  sets: number
  turnNo: number // laufende oder letzte Aufnahme im Leg, 0 = noch keine
  /** Letzte Aufnahme; bei mehreren Spielern leer, sobald der Spieler wieder dran ist. */
  turn: Dart[]
  turnSum: number // 0 bei Bust
  bust: boolean
  points: number // abgeschlossene Aufnahmen im ganzen Match, für den Average
  darts: number
  highestTurn: number
}

export interface MatchState {
  players: PlayerState[]
  active: number // Index in players
  setNo: number
  legNo: number
  /** true, wenn der nächste Dart eine neue Aufnahme beginnt. */
  newTurn: boolean
  winnerId: Id | null
}

/** Durchschnitt pro 3 Darts, z. B. "60,4". */
export const formatAverage = ({ points, darts }: PlayerState) =>
  darts ? ((points / darts) * 3).toFixed(1).replace('.', ',') : '–'

const sum = (darts: Dart[]) => darts.reduce((total, d) => total + dartValue(d), 0)

export function getMatchState(match: Match, darts: Dart[]): MatchState {
  if (match.config.mode !== 'x01') throw new Error('Cricket folgt mit Issue #13')
  const { startScore, outRule } = match.config
  const count = match.playerIds.length

  const players = match.playerIds.map(
    (id): PlayerState => ({ id, rest: startScore, legs: 0, sets: 0, turnNo: 0, turn: [], turnSum: 0, bust: false, points: 0, darts: 0, highestTurn: 0 }),
  )
  const state: MatchState = { players, active: 0, setNo: 1, legNo: 1, newTurn: true, winnerId: null }
  let legsPlayed = 0
  let turnStart = startScore

  for (const dart of darts) {
    if (state.winnerId) throw new Error('Match ist schon beendet')
    const p = players[state.active]
    if (state.newTurn) {
      p.turn = []
      p.turnNo++
      turnStart = p.rest
    }

    p.turn = [...p.turn, dart]
    const result = applyTurn(turnStart, p.turn, outRule === 'double')
    p.rest = result.newScore
    p.bust = result.bust
    p.turnSum = result.bust ? 0 : sum(p.turn)
    state.newTurn = result.bust || result.won || p.turn.length === 3
    if (!state.newTurn) continue
    p.points += p.turnSum
    p.darts += p.turn.length
    p.highestTurn = Math.max(p.highestTurn, p.turnSum)

    if (result.won) {
      p.legs++
      legsPlayed++
      state.legNo++
      if (p.legs === match.format.legsToWinSet) {
        p.sets++
        if (p.sets === match.format.setsToWinMatch) {
          state.winnerId = p.id
          state.legNo--
          continue
        }
        for (const q of players) q.legs = 0
        state.setNo++
        state.legNo = 1
      }
      for (const q of players) {
        q.rest = startScore
        q.turnNo = 0
      }
      state.active = legsPlayed % count
    } else {
      state.active = (state.active + 1) % count
    }

    if (count > 1) Object.assign(players[state.active], { turn: [], turnSum: 0, bust: false })
  }
  return state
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
    restBefore: p.rest,
    bust: after.bust,
  }
}
