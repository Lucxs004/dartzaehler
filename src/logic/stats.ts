// Statistik eines Spielers, berechnet aus den gespeicherten Darts.

import { getMatchState } from './match'
import type { DartRecord, Id, Match } from './model'
import { dartValue } from './x01'

export interface Game {
  match: Match
  darts: DartRecord[]
}

/** null = noch kein Wert, z. B. ohne gewonnenes Leg. Quoten von 0 bis 1. */
export interface X01Stats {
  matches: number
  matchWins: number
  matchWinRate: number | null
  legs: number
  legWins: number
  legWinRate: number | null
  average: number | null
  bestAverage: number | null // bestes Match
  first9Average: number | null
  checkoutRate: number | null
  highestFinish: number | null
  highestTurn: number | null
  bestLeg: number | null // Darts
  dartsPerLeg: number | null // nur gewonnene Legs
  /** Aufnahmen 60–99, 100–139, 140–179 und 180, jede zählt nur einmal. */
  ranges: { from60: number; from100: number; from140: number; max180: number }
}

const max = (values: number[]) => (values.length ? Math.max(...values) : null)
const ratio = (a: number, b: number) => (b ? a / b : null)
const isDoubleAttempt = (rest: number) => rest === 50 || (rest <= 40 && rest % 2 === 0)

/** Filter (Zeitraum, Turnier) setzt der Aufrufer durch die Auswahl der Spiele um. */
export function getX01Stats(playerId: Id, games: Game[]): X01Stats {
  let matches = 0, matchWins = 0, legs = 0
  let points = 0, darts = 0, first9Points = 0, first9Darts = 0
  let doubleAttempts = 0, checkouts = 0
  const averages: number[] = [] // je Match
  const turns: number[] = []
  const finishes: number[] = []
  const wonLegs: number[] = [] // Darts je gewonnenem Leg

  for (const { match, darts: all } of games) {
    if (match.status !== 'finished' || match.config.mode !== 'x01' || !match.playerIds.includes(playerId)) continue
    const doubleOut = match.config.outRule === 'double'
    matches++
    if (match.winnerId === playerId) matchWins++

    const { players, legWinners } = getMatchState(match, all)
    const player = players.find((p) => p.id === playerId)!
    if (player.darts > 0) averages.push((player.points * 3) / player.darts)
    for (const [i, leg] of groupBy(all, (d) => `${d.setNo}-${d.legNo}`).entries()) {
      legs++
      const own = leg.filter((d) => d.playerId === playerId)
      for (const turn of groupBy(own, (d) => d.turnNo)) {
        const score = turn.some((d) => d.bust) ? 0 : turn.reduce((sum, d) => sum + dartValue(d), 0)
        turns.push(score)
        points += score
        darts += turn.length
        if (turn[0].turnNo <= 3) {
          first9Points += score
          first9Darts += turn.length
        }
        if (doubleOut) doubleAttempts += turn.filter((d) => isDoubleAttempt(d.restBefore!)).length
        if (score > 0 && score === turn[0].restBefore) {
          if (legWinners[i] === playerId) wonLegs.push(own.length)
          if (doubleOut) {
            checkouts++
            finishes.push(score)
          }
        }
      }
    }
  }

  const count = (from: number, to: number) => turns.filter((t) => t >= from && t <= to).length

  return {
    matches,
    matchWins,
    matchWinRate: ratio(matchWins, matches),
    legs,
    legWins: wonLegs.length,
    legWinRate: ratio(wonLegs.length, legs),
    average: ratio(points * 3, darts),
    bestAverage: max(averages),
    first9Average: ratio(first9Points * 3, first9Darts),
    checkoutRate: ratio(checkouts, doubleAttempts),
    highestFinish: max(finishes),
    highestTurn: max(turns),
    bestLeg: wonLegs.length ? Math.min(...wonLegs) : null,
    dartsPerLeg: ratio(wonLegs.reduce((a, b) => a + b, 0), wonLegs.length),
    ranges: { from60: count(60, 99), from100: count(100, 139), from140: count(140, 179), max180: count(180, 180) },
  }
}

export interface CricketStats {
  matches: number
  matchWins: number
  matchWinRate: number | null
  legs: number
  legWins: number
  legWinRate: number | null
  marksPerRound: number | null
  bestMarksPerRound: number | null // bestes Match
  bestRound: number | null // Marks
}

export function getCricketStats(playerId: Id, games: Game[]): CricketStats {
  let matches = 0, matchWins = 0, legs = 0, legWins = 0, marks = 0, darts = 0, bestRound = 0
  const averages: number[] = [] // je Match
  for (const { match, darts: all } of games) {
    if (match.status !== 'finished' || match.config.mode !== 'cricket' || !match.playerIds.includes(playerId)) continue
    const { players, legWinners } = getMatchState(match, all)
    const player = players.find((p) => p.id === playerId)!
    matches++
    if (match.winnerId === playerId) matchWins++
    marks += player.points
    darts += player.darts
    if (player.darts > 0) averages.push((player.points * 3) / player.darts)
    bestRound = Math.max(bestRound, player.highestTurn)
    legs += legWinners.length
    legWins += legWinners.filter((id) => id === playerId).length
  }
  return {
    matches,
    matchWins,
    matchWinRate: ratio(matchWins, matches),
    legs,
    legWins,
    legWinRate: ratio(legWins, legs),
    marksPerRound: ratio(marks * 3, darts),
    bestMarksPerRound: max(averages),
    bestRound: matches ? bestRound : null,
  }
}

/** Alle Spieler der beendeten Spiele, bester Average zuerst (bei Cricket Marks pro Runde), ohne Wert zuletzt. */
export function rankByAverage(games: Game[]): Id[] {
  const averages = new Map(
    games
      .filter(({ match }) => match.status === 'finished')
      .flatMap(({ match }) => match.playerIds.map((id) => [id, match.config.mode] as const))
      .map(([id, mode]) => [id, (mode === 'x01' ? getX01Stats(id, games).average : getCricketStats(id, games).marksPerRound) ?? -1]),
  )
  return [...averages.keys()].sort((a, b) => averages.get(b)! - averages.get(a)!)
}

function groupBy<T>(items: T[], key: (item: T) => string | number): T[][] {
  const groups = new Map<string | number, T[]>()
  for (const item of items) {
    const group = groups.get(key(item))
    if (group) group.push(item)
    else groups.set(key(item), [item])
  }
  return [...groups.values()]
}
