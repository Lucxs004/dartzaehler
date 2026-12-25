// Beschriftung und Format der Statistikwerte, gleich im Tab „Statistik“ und nach dem Spiel.

import type { Id } from './logic/model'
import { getCricketStats, getX01Stats, type Game } from './logic/stats'

export type Row = [label: string, value: string]

export const number = (value: number | null, digits = 0) =>
  value === null ? '–' : value.toLocaleString('de', { minimumFractionDigits: digits, maximumFractionDigits: digits })
const percent = (value: number | null) => (value === null ? '–' : `${number(value * 100)} %`)
const average = (value: number | null) => (value === null ? '–' : `Ø ${number(value, 2)}`)
const wins = (won: number, played: number, rate: number | null) => (played ? `${won} von ${played} gewonnen · ${percent(rate)}` : '–')

/** Mit `single` für ein einzelnes Spiel: kürzer und ohne Werte, die erst über mehrere Spiele etwas aussagen. */
export function getX01Rows(playerId: Id, games: Game[], single = false): Row[] {
  const s = getX01Stats(playerId, games)
  return [
    ['Average', average(s.average)],
    ...(single ? [] : [['Höchster Average in einem Spiel', average(s.bestAverage)] as Row]),
    ['First-9-Average', average(s.first9Average)],
    ['Doppelquote', percent(s.checkoutRate)],
    ...(single ? [] : [['Matches', wins(s.matchWins, s.matches, s.matchWinRate)] as Row]),
    ['Legs', single ? `${s.legWins} von ${s.legs}` : wins(s.legWins, s.legs, s.legWinRate)],
    ['Höchstes Finish', number(s.highestFinish)],
    ['Höchste Aufnahme', number(s.highestTurn)],
    ['Bestes Leg', s.bestLeg === null ? '–' : `${s.bestLeg} Darts`],
    ['Darts pro gewonnenem Leg', average(s.dartsPerLeg)],
    ['60+ / 100+ / 140+ / 180', Object.values(s.ranges).join(' / ')],
  ]
}

export function getCricketRows(playerId: Id, games: Game[], single = false): Row[] {
  const c = getCricketStats(playerId, games)
  return [
    ['Marks pro Runde', average(c.marksPerRound)],
    ...(single ? [] : [['Höchster Average in einem Spiel', average(c.bestMarksPerRound)] as Row]),
    ['Beste Runde', c.bestRound === null ? '–' : `${c.bestRound} Marks`],
    ...(single ? [] : [['Matches', wins(c.matchWins, c.matches, c.matchWinRate)] as Row]),
    ['Legs', single ? `${c.legWins} von ${c.legs}` : wins(c.legWins, c.legs, c.legWinRate)],
  ]
}
