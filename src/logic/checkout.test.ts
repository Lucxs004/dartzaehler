import { expect, it } from 'vitest'
import { suggestCheckout } from './checkout'
import { applyTurn } from './x01'

const label = (rest: number, dartsLeft = 3) =>
  suggestCheckout(rest, dartsLeft, 'double')
    ?.map((d) => `${['', '', 'D', 'T'][d.multiplier]}${d.segment}`)
    .join(' ')

const withoutCheckout = (outRule: 'single' | 'double', max: number) =>
  Array.from({ length: max }, (_, i) => i + 1).filter((rest) => !suggestCheckout(rest, 3, outRule))

it.each(['double', 'single'] as const)('jeder Vorschlag gewinnt mit den verbleibenden Darts (%s)', (outRule) => {
  for (let rest = 1; rest <= 180; rest++) {
    for (const dartsLeft of [1, 2, 3]) {
      const darts = suggestCheckout(rest, dartsLeft, outRule)
      if (!darts) continue
      expect(darts.length).toBeLessThanOrEqual(dartsLeft)
      expect(applyTurn(rest, darts, outRule === 'double').won, `Rest ${rest}`).toBe(true)
    }
  }
})

it('kennt alle Reste ohne Checkout', () => {
  expect(withoutCheckout('double', 170)).toEqual([1, 159, 162, 163, 165, 166, 168, 169])
  expect(withoutCheckout('single', 180)).toEqual([163, 166, 169, 172, 173, 175, 176, 178, 179])
})

it('schlägt übliche Wege vor', () => {
  expect(label(170)).toBe('T20 T20 D25')
  expect(label(167)).toBe('T20 T19 D25')
  expect(label(101)).toBe('T20 1 D20')
  expect(label(100)).toBe('T20 D20')
  expect(label(60)).toBe('20 D20')
  expect(label(40)).toBe('D20')
})

it('richtet sich nach den verbleibenden Darts', () => {
  expect(label(50, 1)).toBe('D25')
  expect(label(50, 2)).toBe('10 D20')
  expect(label(100, 1)).toBeUndefined()
})
