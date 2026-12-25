import type { PlayerState } from '../logic/match'
import { dartLabel } from '../logic/x01'

/** Die 3 Darts einer Aufnahme und ihre Summe. */
export default function TurnDisplay({ player: { turn, turnSum, bust }, unit = '' }: { player: PlayerState; unit?: string }) {
  return (
    <div className="turn">
      {[0, 1, 2].map((i) => (
        <span key={i} className="tile">{turn[i] ? dartLabel(turn[i]) : '–'}</span>
      ))}
      <strong className={bust ? 'error' : ''}>{bust ? 'Bust' : turn.length > 0 ? `${turnSum}${unit}` : ''}</strong>
    </div>
  )
}
