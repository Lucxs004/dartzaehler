import { expect, it } from 'vitest'
import { getMatchState } from './match'
import type { Match } from './model'
import { getCricketStats, getX01Stats, rankByAverage, type Game } from './stats'
import { play, setup, setupCricket } from './testUtils'

function finished(text: string, options?: Parameters<typeof setup>[1]): Game {
  const match = setup(['a', 'b'], options)
  const darts = play(match, text)
  const [winnerId] = getMatchState(match, darts).places
  if (!winnerId) throw new Error('Match ist nicht zu Ende')
  return { match: { ...match, status: 'finished', winnerId }, darts }
}

it('liefert ohne Spiele keine Werte statt 0 oder NaN', () => {
  expect(getX01Stats('a', [])).toMatchObject({ matches: 0, average: null, checkoutRate: null, bestLeg: null, highestTurn: null })
})

it('zählt Bust als 0 Punkte mit allen Darts', () => {
  // a: Bust mit 2 Darts, danach 101 mit 3 Darts
  const s = getX01Stats('a', [finished('T20 T20 0 0 0 T20 1 D20')])
  expect(s.average).toBeCloseTo((101 / 5) * 3)
  expect(s).toMatchObject({ bestLeg: 5, highestTurn: 101, highestFinish: 101, matchWinRate: 1, legWinRate: 1 })
})

it('berechnet die Doppelquote aus Resten, die ein Double beendet', () => {
  // a: Rest 40 (daneben), 40 (20), 20 (Treffer) = 1 von 3; Rest 41 und 61 zählen nicht
  const s = getX01Stats('a', [finished('T20 1 0 0 0 0 20 D10')])
  expect(s.checkoutRate).toBeCloseTo(1 / 3)
  // b wirft nur bei Rest 101
  expect(getX01Stats('b', [finished('T20 1 0 0 0 0 20 D10')])).toMatchObject({ checkoutRate: null, matchWinRate: 0, average: 0 })
})

it('wertet Finish und Doppelquote bei Single-Out nicht', () => {
  const s = getX01Stats('a', [finished('T20 1 D20', { outRule: 'single' })])
  expect(s).toMatchObject({ checkoutRate: null, highestFinish: null, bestLeg: 3, legWinRate: 1 })
})

it('First 9 zählt nur die ersten drei Aufnahmen jedes Legs', () => {
  const s = getX01Stats('a', [finished('20 0 0 0 0 0 20 0 0 0 0 0 20 0 0 0 0 0 1 D20')])
  expect(s.first9Average).toBeCloseTo((60 / 9) * 3)
  expect(s.average).toBeCloseTo((101 / 11) * 3)
})

it('ordnet jede Aufnahme genau einem Bereich zu', () => {
  const s = getX01Stats('a', [finished('T20 T20 T20 0 0 0 T20 T20 20 0 0 0 T20 T20 1 0 0 0 20 D20', { startScore: 501 })])
  expect(s.ranges).toEqual({ from60: 1, from100: 1, from140: 1, max180: 1 })
})

it('zählt nur beendete Matches und alle ihre Legs', () => {
  const game = finished('T20 1 D20 T20 1 D20 T20 1 D20', { legs: 2 })
  const aborted: Game = { ...game, match: { ...game.match, status: 'aborted' } }
  expect(getX01Stats('b', [game, aborted])).toMatchObject({ matches: 1, matchWins: 0, matchWinRate: 0, legs: 3, legWins: 1 })
  expect(getX01Stats('b', [game]).legWinRate).toBeCloseTo(1 / 3)
})

it('berechnet Marks pro Runde getrennt von X01', () => {
  const match = setupCricket(['a', 'b'])
  // a: 9 + 9 + 3 Marks mit 8 Darts, b: 1 Mark mit 6 Darts
  const darts = play(match, 'T20 T19 T18 20 0 0 T17 T16 T15 0 0 0 25 D25')
  const games: Game[] = [{ match: { ...match, status: 'finished', winnerId: 'a' }, darts }]
  expect(getCricketStats('a', games)).toMatchObject({ matches: 1, matchWins: 1, matchWinRate: 1, legWins: 1, legWinRate: 1, bestRound: 9 })
  expect(getCricketStats('a', games).marksPerRound).toBeCloseTo((21 / 8) * 3)
  expect(getCricketStats('b', games)).toMatchObject({ legWinRate: 0, bestRound: 1 })
  expect(getX01Stats('a', games).matches).toBe(0)
})

it('zählt beim Spiel um die Plätze nur den ersten Sieger als Leg-Gewinner', () => {
  const match: Match = { ...setup(['a', 'b', 'c']), playOn: true, status: 'finished', winnerId: 'a' }
  const games: Game[] = [{ match, darts: play(match, 'T20 1 D20 T20 1 D20') }]
  expect(getX01Stats('a', games)).toMatchObject({ legs: 1, legWinRate: 1, matchWinRate: 1 })
  expect(getX01Stats('b', games)).toMatchObject({ legs: 1, legWinRate: 0, matchWinRate: 0, highestFinish: 101, bestLeg: null })
})

it('nennt den höchsten Average eines einzelnen Spiels', () => {
  const weak = finished('T20 T20 0 0 0 T20 1 D20') // a: 101 Punkte mit 5 Darts
  const strong = finished('T20 1 D20') // a: 101 Punkte mit 3 Darts, b wirft nicht
  expect(getX01Stats('a', [strong, weak])).toMatchObject({ bestAverage: 101 })
  expect(getX01Stats('b', [strong]).bestAverage).toBeNull()

  const match = setupCricket(['a', 'b'])
  const cricket = (text: string): Game => ({ match: { ...match, status: 'finished', winnerId: 'a' }, darts: play(match, text) })
  const games = [cricket('T20 T19 T18 0 0 0 T17 T16 T15 0 0 0 D25 25'), cricket('T20 T19 0 0 0 0 T18 T17 0 0 0 0 T16 T15 0 0 0 0 D25 25')]
  expect(getCricketStats('a', games).bestMarksPerRound).toBeCloseTo((21 / 8) * 3)
})

it('ordnet die Spieler eines Turniers nach dem Average über alle Spiele', () => {
  const game = (playerIds: string[], text: string, winnerId: string): Game => {
    const match = setup(playerIds)
    return { match: { ...match, status: 'finished', winnerId }, darts: play(match, text) }
  }
  // a: 101 mit 3 und 101 mit 5 Darts, c: 60 mit 3 Darts, b wirft nicht
  const games = [game(['b', 'a'], '0 0 0 T20 1 D20', 'a'), game(['c', 'a'], '20 20 20 T20 T20 0 0 0 T20 1 D20', 'a')]
  expect(rankByAverage(games)).toEqual(['a', 'c', 'b'])
  expect(getX01Stats('a', games).average).toBeCloseTo((202 / 8) * 3)

  const unfinished: Game = { ...games[1], match: { ...games[1].match, status: 'running' } }
  expect(rankByAverage([games[0], unfinished])).toEqual(['a', 'b'])
})

it('ordnet bei Cricket nach Marks pro Runde', () => {
  const match = setupCricket(['a', 'b'])
  const darts = play(match, '20 0 0 T20 T19 T18 0 0 0 T17 T16 T15 0 0 0 D25 25')
  expect(rankByAverage([{ match: { ...match, status: 'finished', winnerId: 'b' }, darts }])).toEqual(['b', 'a'])
})
