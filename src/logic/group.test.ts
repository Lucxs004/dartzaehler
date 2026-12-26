import { describe, expect, it } from 'vitest'
import { getGroupPairs, getLeaguePairs, getPlayoffSlots, getSeeds, getTable, type GroupResult } from './group'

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

it.each([5, 6, 7, 8, 9, 10, 11, 12])('gibt in der Ligaphase bei %i Spielern jedem 2 Spiele gegen verschiedene Gegner', (n) => {
  const players = [...'abcdefghijkl'].slice(0, n)
  const pairs = getLeaguePairs(players)
  expect(new Set(pairs.map((p) => p.toSorted().join(''))).size).toBe(n)
  for (const id of players) {
    expect(pairs.filter((p) => p.includes(id))).toHaveLength(2)
    expect(pairs.filter((p) => p[0] === id)).toHaveLength(1)
  }
  expect(pairs.slice(1).filter((pair, i) => pair.some((id) => pairs[i].includes(id)))).toEqual([])
})

it('lehnt andere Größen der Ligaphase ab', () => {
  expect(() => getLeaguePairs([...'abcd'])).toThrow()
  expect(() => getLeaguePairs([...'abcdefghijklm'])).toThrow()
})

describe('getTable in der Ligaphase', () => {
  const league = (players: string, results: string[], decider = '') => {
    const { rows, tied } = getTable([...players], results.map(result), [...decider], 4)
    return { order: rows.map((r) => r.playerId).join(''), tied: tied.join('') }
  }

  it('nimmt bei gleicher Leg-Differenz die gewonnenen Legs', () => {
    // b und d haben je 1 Sieg und Differenz 0, b mit 3:3 Legs, d mit 2:2
    expect(league('dcbae', ['ab 2:1', 'cd 2:0', 'ea 0:2', 'bc 2:1', 'de 2:0'])).toEqual({ order: 'acbde', tied: '' })
  })

  it('verlangt ein Entscheidungsleg nur um den letzten Platz im Halbfinale', () => {
    // Jeder gewinnt sein erstes Spiel 2:0 und verliert das zweite 0:2
    const circle = ['ab 2:0', 'cd 2:0', 'ea 2:0', 'bc 2:0', 'de 2:0']
    expect(league('abcde', circle).tied).toBe('abcde')
    expect(league('abcde', circle, 'edcba')).toEqual({ order: 'edcba', tied: '' })
  })

  it('lässt sonst das Los entscheiden', () => {
    // a, c und e gleichauf auf Platz 1 bis 3, b, d und f um Platz 4
    const results = ['ab 2:0', 'cd 2:0', 'ef 2:0', 'bc 0:2', 'de 0:2', 'fa 0:2']
    expect(league('abcdef', results)).toMatchObject({ tied: 'bdf' })
    expect(league('abcdef', results, 'dfb')).toEqual({ order: 'acedfb', tied: '' })
    expect(league('ecabdf', results).order.slice(0, 3)).toBe('eca')
  })
})
