import { describe, expect, it } from 'vitest'
import { correctWinner, emptyRounds, emptySlots, fillRandomly, getBracket, getSlotsError, hasFollowing, resetFollowing } from './bracket'
import type { BracketSize, BracketSlot, Match, Tournament } from './model'
import { setup } from './testUtils'

const player = (playerId: string): BracketSlot => ({ type: 'player', playerId })
const bye: BracketSlot = { type: 'bye' }
const won = (id: string, winnerId: string): Match => ({ ...setup(['x', 'y']), id, status: 'finished', winnerId })
const ids = (count: number) => Array.from({ length: count }, (_, i) => `p${i}`)

describe('fillRandomly', () => {
  it.each([4, 8, 16] as BracketSize[])('ergibt bei %i Plätzen immer einen gültigen Baum', (size) => {
    // Mindestens die Hälfte der Plätze muss besetzt sein, sonst sind Doppel-Freilose unvermeidbar.
    for (let count = size / 2; count <= size; count++) {
      for (let run = 0; run < 50; run++) {
        const slots = fillRandomly(emptySlots(size), ids(count))
        expect(getSlotsError(slots)).toBeNull()
        expect(slots.filter((s) => s.type === 'player')).toHaveLength(count)
      }
    }
  })

  it('lässt gesetzte Plätze unverändert', () => {
    for (let run = 0; run < 50; run++) {
      const slots = emptySlots(8)
      slots[3] = player('p0')
      slots[6] = bye
      const filled = fillRandomly(slots, ids(5))
      expect(filled[3]).toEqual(player('p0'))
      expect(filled[6]).toEqual(bye)
      expect(getSlotsError(filled)).toBeNull()
    }
  })
})

it('meldet freie Plätze, doppelte Spieler und zwei Freilose in einer Paarung', () => {
  expect(getSlotsError(emptySlots(4))).toMatch('frei')
  expect(getSlotsError([player('a'), player('b'), player('a'), bye])).toMatch('doppelt')
  expect(getSlotsError([player('a'), player('b'), bye, bye])).toMatch('Freilose')
  expect(getSlotsError([player('a'), bye, bye, player('b')])).toBeNull()
})

it('lässt Sieger und Freilose weiterrücken', () => {
  const slots = [player('a'), player('b'), player('c'), bye]
  const start = getBracket({ slots, rounds: emptyRounds(4) }, [])
  expect(start[0][1]).toMatchObject({ bye: true, winnerId: 'c' })
  expect(start[1][0].players).toEqual([null, 'c'])

  const end = getBracket({ slots, rounds: [['m1', null], ['m2']] }, [won('m1', 'b'), won('m2', 'c')])
  expect(end[1][0]).toMatchObject({ players: ['b', 'c'], winnerId: 'c' })
})

it('zählt ein laufendes Match nicht als entschieden', () => {
  const slots = [player('a'), player('b'), player('c'), player('d')]
  const running: Match = { ...won('m1', 'a'), status: 'running' }
  expect(getBracket({ slots, rounds: [['m1', null], [null]] }, [running])[1][0].players).toEqual([null, null])
})

it('setzt nach einer Korrektur nur die abhängigen Matches zurück', () => {
  const rounds = [['a', 'b', 'c', 'd'], ['e', 'f'], ['g']]
  expect(resetFollowing(rounds, 0, 2)).toEqual({ rounds: [['a', 'b', 'c', 'd'], ['e', null], [null]], removed: ['f', 'g'] })
  expect(resetFollowing(rounds, 2, 0).removed).toEqual([])
})

it('korrigiert den Sieger und bricht nur abhängige Matches ab', () => {
  const { config, format } = setup(['x', 'y'])
  const tournament: Tournament = {
    id: 't', name: 'T', size: 4, config, format, createdAt: 0,
    slots: ['x', 'y', 'c', 'd'].map(player),
    rounds: [['m1', 'm2'], ['m3']],
  }
  const matches = [won('m1', 'x'), won('m2', 'c'), won('m3', 'x')]
  expect(hasFollowing(tournament, 'm1')).toBe(true)
  expect(hasFollowing(tournament, 'm3')).toBe(false)

  const result = correctWinner(tournament, matches, 'm1')
  expect(result.tournament.rounds).toEqual([['m1', 'm2'], [null]])
  expect(result.changed).toMatchObject([
    { id: 'm1', status: 'finished', winnerId: 'y', winnerCorrected: true },
    { id: 'm3', status: 'aborted' },
  ])
  // Zweimal korrigiert ist wieder das echte Ergebnis.
  expect(correctWinner(result.tournament, result.changed, 'm1').changed[0]).toMatchObject({ winnerId: 'x', winnerCorrected: false })
})
