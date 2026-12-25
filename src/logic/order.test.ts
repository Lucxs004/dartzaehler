import { expect, it } from 'vitest'
import { insertSorted, moveItem } from './order'

it('verschiebt einen Eintrag nach oben und unten', () => {
  const items = ['a', 'b', 'c', 'd']
  expect(moveItem(items, 3, 0)).toEqual(['d', 'a', 'b', 'c'])
  expect(moveItem(items, 0, 2)).toEqual(['b', 'c', 'a', 'd'])
  expect(items).toEqual(['a', 'b', 'c', 'd'])
})

it('sortiert die Auswahl unabhängig von der Reihenfolge des Antippens', () => {
  const all = ['a', 'b', 'c', 'd']
  expect(['d', 'b', 'a', 'c'].reduce<string[]>((items, item) => insertSorted(items, item, all), [])).toEqual(all)
})

it('behält beim Hinzufügen eine von Hand geänderte Reihenfolge', () => {
  const result = insertSorted(['d', 'a', 'c'], 'b', ['a', 'b', 'c', 'd'])
  expect(result.filter((item) => item !== 'b')).toEqual(['d', 'a', 'c'])
})
