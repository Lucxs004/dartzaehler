import { useState } from 'react'
import { Undo2 } from 'lucide-react'
import type { Dart, Multiplier } from '../logic/x01'

const NUMBERS = Array.from({ length: 20 }, (_, i) => i + 1)

export default function DartPad({ onDart, onUndo }: { onDart: (dart: Dart) => void; onUndo?: () => void }) {
  const [multiplier, setMultiplier] = useState<Multiplier>(1)

  function hit(segment: number) {
    onDart({ segment, multiplier: segment === 0 ? 1 : multiplier })
    setMultiplier(1)
  }

  const toggle = (m: Multiplier) => setMultiplier(multiplier === m ? 1 : m)

  return (
    <div className="pad">
      {NUMBERS.map((n) => (
        <button key={n} onClick={() => hit(n)}>
          {n}
        </button>
      ))}
      <button className="bull" onClick={() => hit(25)} disabled={multiplier === 3}>
        Bull
      </button>
      <button className="miss" onClick={() => hit(0)}>Miss</button>
      <button className="double" aria-pressed={multiplier === 2} onClick={() => toggle(2)}>
        Double
      </button>
      <button className="triple" aria-pressed={multiplier === 3} onClick={() => toggle(3)}>
        Triple
      </button>
      <button className="undo" aria-label="Rückgängig" onClick={onUndo} disabled={!onUndo}>
        <Undo2 aria-hidden />
      </button>
    </div>
  )
}
