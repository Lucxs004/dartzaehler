// Hilfen für Tests: Matches anlegen und Darts als Text schreiben.

import { createDartRecord } from './match'
import type { DartRecord, Match, OutRule } from './model'
import type { Dart, Multiplier } from './x01'

export function setup(playerIds: string[], options: { startScore?: number; outRule?: OutRule; legs?: number; sets?: number } = {}): Match {
  const { startScore = 101, outRule = 'double', legs = 1, sets = 1 } = options
  return {
    id: 'm',
    status: 'running',
    config: { mode: 'x01', startScore, outRule },
    format: { legsToWinSet: legs, setsToWinMatch: sets },
    playerIds,
    winnerId: null,
    winnerCorrected: false,
    tournamentId: null,
    createdAt: 0,
    finishedAt: null,
  }
}

export const setupCricket = (playerIds: string[], legs = 1): Match => ({ ...setup(playerIds, { legs }), config: { mode: 'cricket' } })

/** "T20 1 D8 0" -> Darts, 0 = Miss */
export const parse = (text: string): Dart[] =>
  text.split(' ').map((t) => {
    const multiplier = ({ D: 2, T: 3 }[t[0]] ?? 1) as Multiplier
    return { segment: Number(t.replace(/^[DT]/, '')), multiplier }
  })

export const play = (match: Match, text: string) =>
  parse(text).reduce<DartRecord[]>((darts, d) => [...darts, createDartRecord(match, darts, d)], [])
