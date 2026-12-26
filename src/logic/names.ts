import type { Player } from './model'

interface Named {
  name: string
}

export const sortByName = (players: Player[]) => [...players].sort((a, b) => a.name.localeCompare(b.name, 'de'))

/** Groß- und Kleinschreibung sowie Leerzeichen am Rand zählen nicht. */
export function isNameTaken(name: string, others: Named[]): boolean {
  const wanted = name.trim().toLowerCase()
  return others.some((o) => o.name.toLowerCase() === wanted)
}

/** Name ohne eigene Eingabe: `base`, sonst die erste freie Nummer ab „(2)“. */
export function getFreeName(base: string, others: Named[]): string {
  let name = base
  for (let n = 2; isNameTaken(name, others); n++) name = `${base} (${n})`
  return name
}
