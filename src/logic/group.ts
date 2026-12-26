// Gruppenphase: Spielplan jeder gegen jeden und Tabelle. Eine Gruppe hat 3 bis 6 Spieler.

import type { BracketSlot, Id, Playoff } from './model'

export interface GroupResult {
  playerIds: Id[]
  winnerId: Id
  legWinners: Id[]
}

export interface TableRow {
  playerId: Id
  played: number
  wins: number
  legsWon: number
  legsLost: number
}

/**
 * Paarungen als Index der Spieler. Der erste wirft an, die Anwürfe sind möglichst gleich verteilt.
 * Reihenfolge nicht ändern: Gespeicherte Turniere ordnen ihre Matches darüber zu.
 */
const SCHEDULES = [
  [[0, 1], [1, 2], [2, 0]],
  [[0, 1], [2, 3], [2, 0], [3, 1], [0, 3], [1, 2]],
  [[0, 1], [2, 3], [4, 0], [1, 2], [3, 4], [0, 2], [1, 3], [2, 4], [3, 0], [4, 1]],
  [[0, 1], [3, 2], [5, 4], [2, 0], [4, 1], [5, 3], [4, 0], [1, 3], [2, 5], [0, 3], [1, 5], [2, 4], [0, 5], [1, 2], [3, 4]],
]

export function getGroupPairs(playerIds: Id[]): Id[][] {
  const schedule = SCHEDULES.find((pairs) => pairs.length === (playerIds.length * (playerIds.length - 1)) / 2)
  if (!schedule) throw new Error('Eine Gruppe hat 3 bis 6 Spieler')
  return schedule.map((pair) => pair.map((i) => playerIds[i]))
}

/**
 * Ligaphase: Die ausgeloste Reihenfolge bildet einen Kreis, jeder spielt gegen seine beiden Nachbarn und wirft einmal an.
 * Zuerst jede zweite Paarung, dann der Rest, damit niemand zweimal hintereinander spielt.
 * Reihenfolge nicht ändern: Gespeicherte Turniere ordnen ihre Matches darüber zu.
 */
export function getLeaguePairs(playerIds: Id[]): Id[][] {
  const n = playerIds.length
  if (n < 5 || n > 12) throw new Error('Eine Ligaphase hat 5 bis 12 Spieler')
  const pairs = playerIds.map((id, i) => [id, playerIds[(i + 1) % n]])
  return [...pairs.filter((_, i) => i % 2 === 0), ...pairs.filter((_, i) => i % 2 === 1)]
}

/**
 * Sortiert nach Siegen, Leg-Differenz und direktem Vergleich.
 * `decider` ist die Reihenfolge aus dem Entscheidungsleg, falls es eins gab.
 * `tied` sind Spieler, die danach noch gleichauf sind. Erst nach dem letzten Gruppenspiel aussagekräftig.
 *
 * `places` gilt für die Ligaphase, in der nicht jeder gegen jeden spielt: Statt des direkten Vergleichs zählen gewonnene Legs,
 * und `tied` sind nur Spieler, die um den letzten dieser Plätze gleichauf sind. Sonst gilt die ausgeloste Reihenfolge.
 */
export function getTable(playerIds: Id[], results: GroupResult[], decider: Id[] = [], places?: number): { rows: TableRow[]; tied: Id[] } {
  const rows = playerIds.map((playerId): TableRow => {
    const own = results.filter((r) => r.playerIds.includes(playerId))
    const legs = own.flatMap((r) => r.legWinners)
    const legsWon = legs.filter((id) => id === playerId).length
    return { playerId, played: own.length, wins: own.filter((r) => r.winnerId === playerId).length, legsWon, legsLost: legs.length - legsWon }
  })
  const isLevel = (a: TableRow, b: TableRow) => a.wins === b.wins && a.legsWon - a.legsLost === b.legsWon - b.legsLost
  /** Siege nur gegen die Spieler, die nach Siegen und Leg-Differenz gleichauf sind. */
  const directWins = (row: TableRow) => {
    const level = rows.filter((r) => isLevel(r, row)).map((r) => r.playerId)
    return results.filter((r) => r.winnerId === row.playerId && r.playerIds.every((id) => level.includes(id))).length
  }

  const compare = (a: TableRow, b: TableRow) =>
    b.wins - a.wins || b.legsWon - b.legsLost - (a.legsWon - a.legsLost) || (places ? b.legsWon - a.legsWon : directWins(b) - directWins(a))
  const isTied = (row: TableRow) => {
    if (!places) return rows.some((r) => r !== row && compare(r, row) === 0)
    const ahead = rows.filter((r) => compare(r, row) < 0).length
    const level = rows.filter((r) => compare(r, row) === 0).length
    return ahead < places && ahead + level > places
  }
  const tied = rows.filter(isTied).map((r) => r.playerId)
  const isDecided = tied.length > 0 && tied.every((id) => decider.includes(id))

  return {
    rows: [...rows].sort((a, b) => compare(a, b) || (isDecided ? decider.indexOf(a.playerId) - decider.indexOf(b.playerId) : 0)),
    tied: isDecided ? [] : tied,
  }
}

/** Setzliste der Endrunde: die fertige Tabelle, bei zwei Gruppen abwechselnd 1. A, 1. B, 2. A, 2. B. */
export const getSeeds = ([a, b]: Id[][]): Id[] => (b ? [a[0], b[0], a[1], b[1]] : a)

/** Plätze der Endrunde für den Turnierbaum. `ranking` ist die Setzliste. Im Halbfinale 1. gegen 4. und 2. gegen 3. */
export function getPlayoffSlots(ranking: Id[], playoff: Playoff): BracketSlot[] {
  const places = { none: [], final: [0, 1], semifinal: [0, 3, 1, 2] }[playoff]
  return places.map((i) => ({ type: 'player', playerId: ranking[i] }))
}
