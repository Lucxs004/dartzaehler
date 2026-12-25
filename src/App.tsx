import { useState } from 'react'
import { applyTurn, type Dart, type Multiplier } from './logic/x01'

// Minimaler Platzhalter: 1 Spieler, 501, Double-Out.
// Dient nur als Startpunkt – UI wird im Projekt weiterentwickelt.

const SEGMENTS = [...Array.from({ length: 20 }, (_, i) => i + 1), 25]

export default function App() {
  const [score, setScore] = useState(501)
  const [darts, setDarts] = useState<Dart[]>([])
  const [mult, setMult] = useState<Multiplier>(1)
  const [message, setMessage] = useState('')

  function throwDart(segment: number) {
    const m: Multiplier = segment === 25 && mult === 3 ? 2 : mult
    const next = [...darts, { segment, multiplier: m }]
    setMult(1)
    const r = applyTurn(score, next)
    if (r.won) {
      setMessage('Gewonnen! 🎯')
      setScore(0)
      setDarts([])
    } else if (r.bust) {
      setMessage('Bust!')
      setDarts([])
    } else if (next.length === 3) {
      setScore(r.newScore)
      setDarts([])
      setMessage('')
    } else {
      setDarts(next)
      setMessage('')
    }
  }

  const preview = applyTurn(score, darts).newScore

  return (
    <main className="app">
      <section className="score">
        <div className="score-value">{preview}</div>
        <div className="darts">
          {[0, 1, 2].map((i) => {
            const d = darts[i]
            const label = d
              ? `${['', 'S', 'D', 'T'][d.multiplier]}${d.segment === 25 ? 'B' : d.segment}`
              : '–'
            return <span key={i}>{label}</span>
          })}
        </div>
        <div className="message">{message}</div>
      </section>

      <section className="mult">
        {([1, 2, 3] as Multiplier[]).map((m) => (
          <button
            key={m}
            className={mult === m ? 'active' : ''}
            onClick={() => setMult(m)}
          >
            {['', 'Single', 'Double', 'Triple'][m]}
          </button>
        ))}
      </section>

      <section className="pad">
        {SEGMENTS.map((s) => (
          <button key={s} onClick={() => throwDart(s)}>
            {s === 25 ? 'Bull' : s}
          </button>
        ))}
        <button onClick={() => throwDart(0)}>Miss</button>
        <button
          onClick={() => {
            setScore(501)
            setDarts([])
            setMessage('')
          }}
        >
          Neu
        </button>
      </section>
    </main>
  )
}
