import { expect, it } from 'vitest'
import { getFreeName, isNameTaken } from './names'

const named = (...names: string[]) => names.map((name) => ({ name }))

it('erkennt vergebene Namen unabhängig von Schreibweise und Leerzeichen', () => {
  expect(isNameTaken(' vereinsabend ', named('Vereinsabend'))).toBe(true)
  expect(isNameTaken('Vereinsabend 2', named('Vereinsabend'))).toBe(false)
})

it('zählt Turniere am selben Tag hoch', () => {
  expect(getFreeName('Turnier', [])).toBe('Turnier')
  expect(getFreeName('Turnier', named('Turnier'))).toBe('Turnier (2)')
  expect(getFreeName('Turnier', named('Turnier', 'Turnier (2)'))).toBe('Turnier (3)')
})

it('vergibt nach dem Umbenennen keinen Namen doppelt', () => {
  expect(getFreeName('Turnier', named('Vereinsabend', 'Turnier (2)'))).toBe('Turnier')
  expect(getFreeName('Turnier', named('Turnier', 'Turnier (3)'))).toBe('Turnier (2)')
})
