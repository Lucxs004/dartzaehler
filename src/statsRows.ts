// Beschriftung und Format der Statistikwerte, gleich im Tab „Statistik“ und nach dem Spiel.

import type { Id } from './logic/model'
import { getCricketStats, getX01Stats, type Game } from './logic/stats'

export type Row = [label: string, value: string]

export const number = (value: number | null, digits = 0) =>
  value === null ? '–' : value.toLocaleString('de', { minimumFractionDigits: digits, maximumFractionDigits: digits })
const percent = (value: number | null) => (value === null ? '–' : `${number(value * 100)} %`)
const average = (value: number | null) => (value === null ? '–' : `Ø ${number(value, 2)}`)
const wins = (won: number, played: number, rate: number | null) => (played ? `${won} von ${played} gewonnen · ${percent(rate)}` : '–')

/** 'player' ausführlich für einen Spieler, sonst kurz für die Tabelle eines Turniers oder eines einzelnen Spiels. */
type View = 'player' | 'tournament' | 'match'

const played = (view: View, won: number, total: number, rate: number | null) => (view === 'player' ? wins(won, total, rate) : `${won} von ${total}`)

/** Bei einem einzelnen Spiel entfallen Werte, die erst über mehrere Spiele etwas aussagen. */
export function getX01Rows(playerId: Id, games: Game[], view: View = 'player'): Row[] {
  const s = getX01Stats(playerId, games)
  return [
    ['Average', average(s.average)],
    ...(view === 'match' ? [] : [['Höchster Average in einem Spiel', average(s.bestAverage)] as Row]),
    ['First-9-Average', average(s.first9Average)],
    ['Doppelquote', percent(s.checkoutRate)],
    ...(view === 'match' ? [] : [['Matches', played(view, s.matchWins, s.matches, s.matchWinRate)] as Row]),
    ['Legs', played(view, s.legWins, s.legs, s.legWinRate)],
    ['Höchstes Finish', number(s.highestFinish)],
    ['Höchste Aufnahme', number(s.highestTurn)],
    ['Bestes Leg', s.bestLeg === null ? '–' : `${s.bestLeg} Darts`],
    ['Darts pro gewonnenem Leg', average(s.dartsPerLeg)],
    ['60+ / 100+ / 140+ / 180', Object.values(s.ranges).join(' / ')],
  ]
}

export function getCricketRows(playerId: Id, games: Game[], view: View = 'player'): Row[] {
  const c = getCricketStats(playerId, games)
  return [
    ['Marks pro Runde', average(c.marksPerRound)],
    ...(view === 'match' ? [] : [['Höchster Average in einem Spiel', average(c.bestMarksPerRound)] as Row]),
    ['Beste Runde', c.bestRound === null ? '–' : `${c.bestRound} Marks`],
    ...(view === 'match' ? [] : [['Matches', played(view, c.matchWins, c.matches, c.matchWinRate)] as Row]),
    ['Legs', played(view, c.legWins, c.legs, c.legWinRate)],
  ]
}
