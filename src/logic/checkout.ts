// Checkout-Vorschläge für X01.

import type { OutRule } from './model'
import { dartValue, type Dart, type Multiplier } from './x01'

const SEGMENTS = [...Array.from({ length: 20 }, (_, i) => 20 - i), 25]
// Höchster Wert zuerst: bei gleichen Kosten steht der größte Wurf vorn (T20 1 D20 statt 1 T20 D20).
const ALL: Dart[] = ([1, 2, 3] as Multiplier[])
  .flatMap((multiplier) => SEGMENTS.filter((s) => s < 25 || multiplier < 3).map((segment) => ({ segment, multiplier })))
  .sort((a, b) => dartValue(b) - dartValue(a))

// Je kleiner, desto lieber. Nur die Reihenfolge der Vorschläge hängt davon ab, nicht ihre Richtigkeit.
const EXTRA_DART = 3
const BULLSEYE = 6
const TRIPLE: Record<number, number> = { 20: 1, 19: 1.2, 18: 1.5, 17: 2 }
const FINISH: Record<number, number> = { 20: 0, 16: 0.1, 18: 0.5, 12: 0.5, 10: 0.5, 8: 0.5, 14: 1, 6: 1, 4: 1, 2: 1.5 }

function setupCost({ segment, multiplier }: Dart) {
  if (segment === 25) return multiplier === 2 ? BULLSEYE : 3
  return [0, 0, 5, TRIPLE[segment] ?? 3][multiplier]
}

function finishCost(d: Dart, outRule: OutRule) {
  if (outRule === 'single') return setupCost(d)
  if (d.multiplier !== 2) return Infinity
  return d.segment === 25 ? BULLSEYE : (FINISH[d.segment] ?? 2)
}

function best(rest: number, dartsLeft: number, outRule: OutRule): { darts: Dart[]; cost: number } | null {
  let result: { darts: Dart[]; cost: number } | null = null
  const offer = (darts: Dart[], cost: number) => {
    if (cost < (result?.cost ?? Infinity)) result = { darts, cost }
  }
  for (const d of ALL) {
    const left = rest - dartValue(d)
    if (left === 0) offer([d], finishCost(d, outRule))
    if (left <= 0 || dartsLeft === 1) continue
    const next = best(left, dartsLeft - 1, outRule)
    if (next) offer([d, ...next.darts], next.cost + setupCost(d) + EXTRA_DART)
  }
  return result
}

/** Weg zum Leg-Gewinn mit den verbleibenden Darts der Aufnahme oder null. */
export function suggestCheckout(rest: number, dartsLeft: number, outRule: OutRule): Dart[] | null {
  if (rest > dartsLeft * 60) return null
  return best(rest, dartsLeft, outRule)?.darts ?? null
}
