import { expect, it } from 'vitest'
import { getMatchState } from './match'
import { parse, play, setupCricket } from './testUtils'

const MISS = '0 0 0'
const state = (players: string[], text: string) => getMatchState(setupCricket(players), parse(text))

it('zählt Single, Double und Triple als Marks, Bull einfach und doppelt', () => {
  const p = state(['a', 'b'], '20 D19 T18').players[0]
  expect(p.cricket.marks).toMatchObject({ 20: 1, 19: 2, 18: 3 })
  expect(p).toMatchObject({ turnSum: 6, points: 6, darts: 3 })
  expect(state(['a', 'b'], '25 D25 0').players[0].cricket).toMatchObject({ marks: { 25: 3 }, score: 0 })
})

it('ignoriert Felder außerhalb der Ziele', () => {
  expect(state(['a', 'b'], 'T14 D1 0').players[0]).toMatchObject({ turnSum: 0, cricket: { score: 0 } })
})

it('Triple auf ein Feld mit 2 Marks schließt es und bringt 2 × Feldwert', () => {
  expect(state(['a', 'b'], 'D20 T20 0').players[0]).toMatchObject({ turnSum: 5, cricket: { score: 40, marks: { 20: 3 } } })
})

it('ein bei allen geschlossenes Feld bringt weder Punkte noch Marks', () => {
  expect(state(['a', 'b'], `T20 0 0 T20 T20 0`).players[1]).toMatchObject({ turnSum: 3, cricket: { score: 0 } })
})

it('punktet bei 3 Spielern, solange einer das Feld offen hat', () => {
  expect(state(['a', 'b', 'c'], `T20 0 0 T20 T20 0`).players[1].cricket.score).toBe(60)
})

it('alle Felder zu reicht nur mit mindestens gleich vielen Punkten', () => {
  const closeAll = ['T20 T19 T18', 'T17 T16 T15']
  // b holt vorher 20 Punkte, a schließt alles und muss noch punkten.
  const behind = `${MISS} T20 20 0 ${closeAll[0]} ${MISS} ${closeAll[1]} ${MISS} 25 D25`
  const s = state(['a', 'b'], behind)
  expect(s.winnerId).toBeNull()
  expect(state(['a', 'b'], `${behind} 25`).winnerId).toBe('a') // 25 gegen 20
  // Gleichstand genügt
  expect(state(['a', 'b'], `${closeAll[0]} ${MISS} ${closeAll[1]} ${MISS} 25 D25`).winnerId).toBe('a')
})

it('läuft allein und beginnt jedes Leg mit leerer Tafel', () => {
  const match = setupCricket(['a'], 2)
  const leg = 'T20 T19 T18 T17 T16 T15 25 D25'
  const s = getMatchState(match, parse(leg))
  expect(s).toMatchObject({ winnerId: null, legNo: 2, newTurn: true })
  expect(s.players[0].cricket).toMatchObject({ score: 0, marks: { 20: 0 } })
  expect(getMatchState(match, parse(`${leg} ${leg}`)).winnerId).toBe('a')
  expect(play(match, '20')[0].restBefore).toBeNull()
})
