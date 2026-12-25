/** Verschiebt einen Eintrag an eine andere Stelle, das Original bleibt unverändert. */
export function moveItem<T>(items: T[], from: number, to: number): T[] {
  const result = [...items]
  result.splice(to, 0, ...result.splice(from, 1))
  return result
}

/**
 * Fügt einen Eintrag vor dem ersten ein, der in `sorted` hinter ihm steht.
 * Eine sortierte Auswahl bleibt so sortiert, eine von Hand geänderte Reihenfolge bleibt erhalten.
 */
export function insertSorted<T>(items: T[], item: T, sorted: T[]): T[] {
  const rank = sorted.indexOf(item)
  const next = items.findIndex((other) => sorted.indexOf(other) > rank)
  return next < 0 ? [...items, item] : [...items.slice(0, next), item, ...items.slice(next)]
}
