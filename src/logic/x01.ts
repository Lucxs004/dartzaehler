// Reine Spiellogik für X01 (301/501/...). Keine UI-Abhängigkeiten.

export type Multiplier = 1 | 2 | 3

export interface Dart {
  segment: number // 0 = Miss, 1–20, 25 = Bull
  multiplier: Multiplier
}

export interface TurnResult {
  newScore: number
  bust: boolean
  won: boolean
}

export function dartValue(d: Dart): number {
  if (d.segment === 25 && d.multiplier === 3) {
    throw new Error('Triple Bull gibt es nicht')
  }
  return d.segment * d.multiplier
}

/** Anzeige eines Darts, z. B. "T20", "20", "DBull" oder "0" für Miss. */
export const dartLabel = ({ segment, multiplier }: Dart) =>
  segment === 0 ? '0' : ['', '', 'D', 'T'][multiplier] + (segment === 25 ? 'Bull' : segment)

/**
 * Wertet eine Aufnahme (max. 3 Darts) aus.
 * Double-Out: Rest muss mit einem Double (inkl. Bull 50) auf genau 0 gebracht werden.
 * Bust: Rest < 0, Rest = 1 (bei Double-Out) oder 0 ohne Double -> Score bleibt wie vor der Aufnahme.
 */
export function applyTurn(
  score: number,
  darts: Dart[],
  doubleOut = true,
): TurnResult {
  if (darts.length > 3) throw new Error('Maximal 3 Darts pro Aufnahme')

  let rest = score
  for (const d of darts) {
    rest -= dartValue(d)
    const finishedWithDouble = d.multiplier === 2
    if (rest === 0) {
      if (!doubleOut || finishedWithDouble) {
        return { newScore: 0, bust: false, won: true }
      }
      return { newScore: score, bust: true, won: false }
    }
    if (rest < 0 || (doubleOut && rest === 1)) {
      return { newScore: score, bust: true, won: false }
    }
  }
  return { newScore: rest, bust: false, won: false }
}
