import { describe, expect, it } from 'vitest'
import { createDartRecord, getMatchState } from './match'
import type { DartRecord, Match, OutRule } from './model'
import type { Dart, Multiplier } from './x01'

function setup(playerIds: string[], options: { startScore?: number; outRule?: OutRule; legs?: number; sets?: number } = {}): Match {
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

/** "T20 1 D8 0" -> Darts, 0 = Miss */
const parse = (text: string): Dart[] =>
  text.split(' ').map((t) => {
    const multiplier = ({ D: 2, T: 3 }[t[0]] ?? 1) as Multiplier
    return { segment: Number(t.replace(/^[DT]/, '')), multiplier }
  })

const play = (match: Match, text: string) =>
  parse(text).reduce<DartRecord[]>((darts, d) => [...darts, createDartRecord(match, darts, d)], [])

const MISS = '0 0 0'
const WIN = 'T20 1 D20' // 101 mit 3 Darts

describe('getMatchState', () => {
  it('zeigt Darts und Summe der Runde, bis der Spieler wieder dran ist', () => {
    const match = setup(['a', 'b'], { startScore: 501 })
    let s = getMatchState(match, parse('T20 20 1'))
    expect(s.players[0]).toMatchObject({ rest: 420, turnSum: 81, points: 81, darts: 3, highestTurn: 81 })
    expect(s.players[0].turn).toHaveLength(3)
    expect(s.active).toBe(1)
    s = getMatchState(match, parse(`T20 20 1 ${MISS}`))
    expect(s.active).toBe(0)
    expect(s.players[0].turn).toEqual([])
  })

  it('lässt die Runde bei nur einem Spieler bis zum nächsten Dart stehen', () => {
    const match = setup(['a'], { startScore: 501 })
    expect(getMatchState(match, parse('20 20 20')).players[0].turnSum).toBe(60)
    expect(getMatchState(match, parse('20 20 20 5')).players[0].turnSum).toBe(5)
  })

  it('zählt bei Bust 0 Punkte und wechselt sofort', () => {
    const s = getMatchState(setup(['a', 'b']), parse('T20 T20'))
    expect(s.players[0]).toMatchObject({ rest: 101, bust: true, turnSum: 0, points: 0, darts: 2 })
    expect(s.active).toBe(1)
  })

  it('beachtet Single-Out', () => {
    expect(getMatchState(setup(['a'], { outRule: 'single' }), parse('T20 20 1 20')).winnerId).toBe('a')
    expect(getMatchState(setup(['a']), parse('T20 20 1 20')).winnerId).toBeNull()
  })

  it('wechselt den Anwurf pro Leg reihum, auch mit 3 Spielern', () => {
    const match = setup(['a', 'b', 'c'], { legs: 3 })
    expect(getMatchState(match, parse(WIN)).active).toBe(1)
    expect(getMatchState(match, parse(`${WIN} ${WIN}`)).active).toBe(2)
    expect(getMatchState(match, parse(`${WIN} ${WIN} ${WIN}`)).active).toBe(0)
  })

  it('zählt Legs und Sets und beendet das Match', () => {
    const match = setup(['a', 'b'], { legs: 2, sets: 2 })
    // Leg 2 und 4 beginnt b und trifft nichts.
    const set1 = `${WIN} ${MISS} ${WIN}`
    let s = getMatchState(match, parse(set1))
    expect(s).toMatchObject({ setNo: 2, legNo: 1, active: 0, winnerId: null })
    expect(s.players[0]).toMatchObject({ sets: 1, legs: 0, rest: 101 })
    s = getMatchState(match, parse(`${set1} ${set1}`))
    expect(s.winnerId).toBe('a')
    expect(s.players[0].sets).toBe(2)
    expect(() => getMatchState(match, parse(`${set1} ${set1} 1`))).toThrow()
  })

  it('kommt mit 8 Spielern zurecht', () => {
    const match = setup([...'abcdefgh'])
    expect(getMatchState(match, parse(Array(8).fill(MISS).join(' '))).active).toBe(0)
  })
})

describe('createDartRecord', () => {
  it('nummeriert über Bust, Leg- und Setwechsel richtig', () => {
    const match = setup(['a', 'b'], { sets: 2 })
    const darts = play(match, `T20 T20 0 0 0 T20 1 D20 5`)
    const brief = darts.map((d) => [d.playerId, d.setNo, d.legNo, d.turnNo, d.dartNo, d.restBefore, d.bust])
    expect(brief).toEqual([
      ['a', 1, 1, 1, 1, 101, false],
      ['a', 1, 1, 1, 2, 41, true],
      ['b', 1, 1, 1, 1, 101, false],
      ['b', 1, 1, 1, 2, 101, false],
      ['b', 1, 1, 1, 3, 101, false],
      ['a', 1, 1, 2, 1, 101, false],
      ['a', 1, 1, 2, 2, 41, false],
      ['a', 1, 1, 2, 3, 40, false],
      ['b', 2, 1, 1, 1, 101, false],
    ])
    expect(darts.map((d) => d.seq)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8])
  })

  it('Undo über Spieler-, Leg- und Setwechsel ergibt den alten Stand', () => {
    const match = setup(['a', 'b'], { legs: 1, sets: 3 })
    const darts = play(match, `${WIN} T20 T20 ${MISS} ${WIN}`)
    // Den letzten Dart entfernen und erneut werfen muss denselben Datensatz ergeben.
    darts.forEach((d, i) => expect(createDartRecord(match, darts.slice(0, i), d)).toEqual(d))
    expect(getMatchState(match, darts.slice(0, 2))).toMatchObject({ setNo: 1, active: 0, newTurn: false })
    expect(getMatchState(match, darts.slice(0, 2)).players[0].rest).toBe(40)
  })
})
