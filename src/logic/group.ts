// Gruppenphase: Spielplan jeder gegen jeden und Tabelle. Eine Gruppe hat 3 oder 4 Spieler.

import type { BracketSlot, Id } from './model'

/** Was nach der Gruppe kommt: nur die Tabelle, direkt das Finale oder Halbfinale und Finale. */
export type Playoff = 'none' | 'final' | 'semifinal'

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

/** Paarungen als Index der Spieler. Der erste wirft an, die Anwürfe sind möglichst gleich verteilt. */
const SCHEDULES = [
  [[0, 1], [1, 2], [2, 0]],
  [[0, 1], [2, 3], [2, 0], [3, 1], [0, 3], [1, 2]],
]

export function getGroupPairs(playerIds: Id[]): Id[][] {
  const schedule = SCHEDULES.find((pairs) => pairs.length === (playerIds.length * (playerIds.length - 1)) / 2)
  if (!schedule) throw new Error('Eine Gruppe hat 3 oder 4 Spieler')
  return schedule.map((pair) => pair.map((i) => playerIds[i]))
}

/**
 * Sortiert nach Siegen, Leg-Differenz und direktem Vergleich.
 * `decider` ist die Reihenfolge aus dem Entscheidungsleg, falls es eins gab.
 * `tied` sind Spieler, die danach noch gleichauf sind. Erst nach dem letzten Gruppenspiel aussagekräftig.
 */
export function getTable(playerIds: Id[], results: GroupResult[], decider: Id[] = []): { rows: TableRow[]; tied: Id[] } {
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
    b.wins - a.wins || b.legsWon - b.legsLost - (a.legsWon - a.legsLost) || directWins(b) - directWins(a)
  const isTied = (row: TableRow) => rows.some((r) => r !== row && compare(r, row) === 0)
  const tied = rows.filter(isTied).map((r) => r.playerId)
  const isDecided = tied.length > 0 && tied.every((id) => decider.includes(id))

  return {
    rows: [...rows].sort((a, b) => compare(a, b) || (isDecided ? decider.indexOf(a.playerId) - decider.indexOf(b.playerId) : 0)),
    tied: isDecided ? [] : tied,
  }
}

/** Plätze der Endrunde für den Turnierbaum. `ranking` ist die fertige Tabelle. Im Halbfinale 1. gegen 4. und 2. gegen 3. */
export function getPlayoffSlots(ranking: Id[], playoff: Playoff): BracketSlot[] {
  const places = { none: [], final: [0, 1], semifinal: [0, 3, 1, 2] }[playoff]
  return places.map((i) => ({ type: 'player', playerId: ranking[i] }))
}
