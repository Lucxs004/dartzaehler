import type { PlayerState } from '../logic/match'
import { dartLabel } from '../logic/x01'

/** Die 3 Darts einer Aufnahme und ihre Summe. */
export default function TurnDisplay({ player: { turn, turnSum, bust } }: { player: PlayerState }) {
  return (
    <div className="turn">
      {[0, 1, 2].map((i) => (
        <span key={i}>{turn[i] ? dartLabel(turn[i]) : '–'}</span>
      ))}
      <strong className={bust ? 'error' : ''}>{bust ? 'Bust' : turn.length > 0 ? turnSum : ''}</strong>
    </div>
  )
}
