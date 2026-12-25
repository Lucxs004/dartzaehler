import { describe, expect, it } from 'vitest'
import { getGroupPairs, getPlayoffSlots, getSeeds, getTable, type GroupResult } from './group'

/** "ab 2:1" = a gegen b, 2:1 Legs. */
const result = (text: string): GroupResult => {
  const [a, b] = text
  const [legsA, legsB] = text.slice(3).split(':').map(Number)
  return { playerIds: [a, b], winnerId: legsA > legsB ? a : b, legWinners: [...Array(legsA).fill(a), ...Array(legsB).fill(b)] }
}
const table = (players: string, results: string[], decider = '') => {
  const { rows, tied } = getTable([...players], results.map(result), [...decider])
  return { order: rows.map((r) => r.playerId).join(''), tied: tied.join(''), rows }
}

it.each(['abc', 'abcd', 'abcde', 'abcdef'])('lässt bei %s jeden einmal gegen jeden spielen', (players) => {
  const pairs = getGroupPairs([...players])
  const n = players.length
  expect(new Set(pairs.map((p) => p.toSorted().join(''))).size).toBe((n * (n - 1)) / 2)
  // Anwürfe höchstens um eins verschieden
  const starts = [...players].map((id) => pairs.filter((p) => p[0] === id).length)
  expect(Math.max(...starts) - Math.min(...starts)).toBeLessThanOrEqual(1)
})

it('lehnt andere Gruppengrößen ab', () => {
  expect(() => getGroupPairs([...'ab'])).toThrow()
  expect(() => getGroupPairs([...'abcdefg'])).toThrow()
})

describe('getTable', () => {
  it('sortiert nach Siegen und zählt Spiele und Legs', () => {
    const { order, tied, rows } = table('abcd', ['ab 2:0', 'cd 2:1', 'ca 1:2', 'db 0:2', 'ad 2:1', 'bc 1:2'])
    expect(order).toBe('acbd')
    expect(tied).toBe('')
    expect(rows[0]).toEqual({ playerId: 'a', played: 3, wins: 3, legsWon: 6, legsLost: 2 })
    expect(rows[3]).toEqual({ playerId: 'd', played: 3, wins: 0, legsWon: 2, legsLost: 6 })
  })

  it('nimmt bei gleich vielen Siegen die Leg-Differenz', () => {
    expect(table('abc', ['ab 2:1', 'bc 2:0', 'ca 2:1'])).toMatchObject({ order: 'bac', tied: '' })
  })

  it('nimmt bei gleicher Leg-Differenz den direkten Vergleich', () => {
    // a und b haben je 2 Siege und +2, b hat gegen a gewonnen
    expect(table('abcd', ['ab 1:2', 'cd 2:0', 'ca 0:2', 'db 2:1', 'ad 2:1', 'bc 2:0'])).toMatchObject({ order: 'bacd', tied: '' })
  })

  it('meldet einen Gleichstand im Kreis und löst ihn mit dem Entscheidungsleg', () => {
    const circle = ['ab 2:1', 'bc 2:1', 'ca 2:1', 'ad 2:0', 'bd 2:0', 'cd 2:0']
    expect(table('abcd', circle)).toMatchObject({ order: 'abcd', tied: 'abc' })
    expect(table('abcd', circle, 'cab')).toMatchObject({ order: 'cabd', tied: '' })
  })

  it('ignoriert ein Entscheidungsleg, das nicht mehr zum Gleichstand passt', () => {
    expect(table('abc', ['ab 2:1', 'bc 2:0', 'ca 2:1'], 'cab')).toMatchObject({ order: 'bac', tied: '' })
  })
})

it('setzt die Endrunde nach der Tabelle', () => {
  const ids = (playoff: Parameters<typeof getPlayoffSlots>[1]) =>
    getPlayoffSlots([...'abcd'], playoff).map((s) => s.type === 'player' && s.playerId).join('')
  expect(ids('none')).toBe('')
  expect(ids('final')).toBe('ab')
  expect(ids('semifinal')).toBe('adbc')
})

it.each(['abcde', 'abcdef'])('lässt bei %s niemanden zweimal hintereinander spielen', (players) => {
  const pairs = getGroupPairs([...players])
  expect(pairs.slice(1).filter((pair, i) => pair.some((id) => pairs[i].includes(id)))).toEqual([])
})

it('setzt bei zwei Gruppen jeden Sieger gegen den Zweiten der anderen Gruppe', () => {
  const seeds = getSeeds([[...'abc'], [...'xyz']])
  const ids = (playoff: 'final' | 'semifinal') => getPlayoffSlots(seeds, playoff).map((s) => s.type === 'player' && s.playerId).join('')
  expect(ids('semifinal')).toBe('ayxb')
  expect(ids('final')).toBe('ax')
})
