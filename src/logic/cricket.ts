// Standard-Cricket mit Punkten.

import type { Dart } from './x01'

export const CRICKET_TARGETS = [20, 19, 18, 17, 16, 15, 25]

export interface CricketState {
  marks: Record<number, number> // je Zielfeld 0 bis 3, 3 = geschlossen
  score: number
}

export const newCricketState = (): CricketState => ({
  marks: Object.fromEntries(CRICKET_TARGETS.map((t) => [t, 0])),
  score: 0,
})

/**
 * Wertet einen Dart für `player` und ändert dessen Stand.
 * Liefert die gezählten Marks: bis zum Schließen, danach nur solange ein Gegner das Feld offen hat.
 */
export function applyCricketDart(player: CricketState, opponents: CricketState[], { segment, multiplier }: Dart): number {
  if (!(segment in player.marks)) return 0
  const closing = Math.min(multiplier, 3 - player.marks[segment])
  const scoring = opponents.some((o) => o.marks[segment] < 3) ? multiplier - closing : 0
  player.marks[segment] += closing
  player.score += scoring * segment
  return closing + scoring
}

export const hasWonCricket = (player: CricketState, opponents: CricketState[]) =>
  CRICKET_TARGETS.every((t) => player.marks[t] === 3) && opponents.every((o) => player.score >= o.score)
