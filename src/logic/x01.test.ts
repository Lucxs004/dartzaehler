import { describe, expect, it } from 'vitest'
import { applyTurn } from './x01'

describe('applyTurn (X01, Double-Out)', () => {
  it('zieht normale Würfe ab', () => {
    const r = applyTurn(501, [
      { segment: 20, multiplier: 3 },
      { segment: 20, multiplier: 3 },
      { segment: 20, multiplier: 3 },
    ])
    expect(r).toEqual({ newScore: 321, bust: false, won: false })
  })

  it('gewinnt mit Double auf 0', () => {
    const r = applyTurn(40, [{ segment: 20, multiplier: 2 }])
    expect(r.won).toBe(true)
  })

  it('gewinnt mit Bull (50)', () => {
    const r = applyTurn(50, [{ segment: 25, multiplier: 2 }])
    expect(r.won).toBe(true)
  })

  it('Bust bei 0 ohne Double', () => {
    const r = applyTurn(20, [{ segment: 20, multiplier: 1 }])
    expect(r).toEqual({ newScore: 20, bust: true, won: false })
  })

  it('Bust bei Rest 1', () => {
    const r = applyTurn(21, [{ segment: 20, multiplier: 1 }])
    expect(r.bust).toBe(true)
  })

  it('Bust bei Überwerfen', () => {
    const r = applyTurn(10, [{ segment: 20, multiplier: 1 }])
    expect(r.bust).toBe(true)
  })

  it('Single-Out erlaubt Finish ohne Double', () => {
    const r = applyTurn(20, [{ segment: 20, multiplier: 1 }], false)
    expect(r.won).toBe(true)
  })
})
