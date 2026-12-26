import { describe, expect, it } from 'vitest'
import { createDartRecord, getMatchState, getOpenMatches, getRematchOrder } from './match'
import type { Match } from './model'
import { parse, play, setup } from './testUtils'

const MISS = '0 0 0'
const WIN = 'T20 1 D20' // 101 mit 3 Darts

describe('getRematchOrder', () => {
  it('lässt den Verlierer beginnen, auch wenn er schon begonnen hatte', () => {
    const match = setup(['a', 'b'])
    expect(getRematchOrder(getMatchState(match, parse(WIN)))).toEqual(['b', 'a'])
    expect(getRematchOrder(getMatchState(match, parse(`${MISS} ${WIN}`)))).toEqual(['a', 'b'])
  })

  it('kehrt bei mehr Spielern die Platzierung um', () => {
    const match = setup(['a', 'b', 'c', 'd'])
    const darts = parse(`20 0 0 ${MISS} 5 0 0 ${WIN}`)
    // d gewinnt, Rest: a 81, b 101, c 96
    expect(getRematchOrder(getMatchState(match, darts))).toEqual(['b', 'c', 'a', 'd'])
    // Alle Plätze ausgespielt: a, b, dann bleibt c übrig
    const all = getMatchState({ ...setup(['a', 'b', 'c']), playOn: true }, parse(`${WIN} ${WIN}`))
    expect(getRematchOrder(all)).toEqual(['c', 'b', 'a'])
  })

  it('ändert allein nichts', () => {
    expect(getRematchOrder(getMatchState(setup(['a']), parse(WIN)))).toEqual(['a'])
  })
})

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
    expect(getMatchState(setup(['a'], { outRule: 'single' }), parse('T20 20 1 20')).places[0]).toBe('a')
    expect(getMatchState(setup(['a']), parse('T20 20 1 20')).over).toBe(false)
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
    expect(s).toMatchObject({ setNo: 2, legNo: 1, active: 0, over: false })
    expect(s.players[0]).toMatchObject({ sets: 1, legs: 0, rest: 101 })
    s = getMatchState(match, parse(`${set1} ${set1}`))
    expect(s.places[0]).toBe('a')
    expect(s.players[0].sets).toBe(2)
    expect(() => getMatchState(match, parse(`${set1} ${set1} 1`))).toThrow()
  })

  it('zählt Darts und Punkte je Leg neu, das Match läuft weiter', () => {
    const match = setup(['a', 'b'], { legs: 2 })
    let s = getMatchState(match, parse(`20 20 20 ${MISS}`))
    expect(s.players[0]).toMatchObject({ legPoints: 60, legDarts: 3 })
    s = getMatchState(match, parse(`${WIN} ${MISS} 20 20 20`))
    expect(s.players[0]).toMatchObject({ points: 161, darts: 6, legPoints: 60, legDarts: 3 })
    expect(s.players[1]).toMatchObject({ darts: 3, legPoints: 0, legDarts: 3 })
  })

  it('kommt mit 8 Spielern zurecht', () => {
    const match = setup([...'abcdefgh'])
    expect(getMatchState(match, parse(Array(8).fill(MISS).join(' '))).active).toBe(0)
  })
})

describe('Spiel um die Plätze', () => {
  const match = { ...setup(['a', 'b', 'c']), playOn: true }

  it('überspringt den Sieger, die übrigen behalten ihren Rest', () => {
    const s = getMatchState(match, parse(`20 0 0 T20 0 0 0 0 0 1 D20 D20 20 1 0`))
    // a hat 101 beendet, b steht nach 20 1 0 auf 20
    expect(s).toMatchObject({ places: ['a'], over: false, active: 2, legNo: 1 })
    expect(s.players.map((p) => p.rest)).toEqual([0, 20, 101])
  })

  it('endet, wenn nur noch einer übrig ist, und zählt das Leg nur für den Sieger', () => {
    const s = getMatchState(match, parse(`${WIN} ${MISS} ${WIN}`))
    expect(s).toMatchObject({ places: ['a', 'c'], over: true, legWinners: ['a'] })
  })

  it('endet ohne Weiterspielen beim ersten Sieger', () => {
    expect(getMatchState({ ...match, playOn: false }, parse(WIN))).toMatchObject({ places: ['a'], over: true })
  })

  it('spielt bei mehreren Legs mit dem alten Legstand weiter', () => {
    const legs = { ...setup(['a', 'b', 'c'], { legs: 2 }), playOn: true }
    // a, b, a gewinnen je ein Leg; Leg 3 beginnt c. b beendet es danach und hat 2 Legs.
    const text = [WIN, WIN, MISS, WIN, WIN].join(' ')
    expect(getMatchState(legs, parse(text))).toMatchObject({ places: ['a', 'b'], over: true, legWinners: ['a', 'b', 'a'] })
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

it('listet nur laufende und pausierte Matches, neueste zuerst', () => {
  const match = (id: string, status: Match['status'], createdAt: number): Match => ({ ...setup(['a', 'b']), id, status, createdAt })
  const matches = [match('old', 'paused', 1), match('done', 'finished', 2), match('new', 'running', 3), match('gone', 'aborted', 4)]
  expect(getOpenMatches(matches).map((m) => m.id)).toEqual(['new', 'old'])
})
