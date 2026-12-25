import type { PlayerState } from '../logic/match'
import { dartLabel } from '../logic/x01'

/** Die 3 Darts einer Aufnahme, darunter ihre Summe. Der Platz ist auch ohne Darts belegt, damit nichts springt. */
export default function TurnDisplay({ player: { turn, turnSum, bust }, unit = '' }: { player: PlayerState; unit?: string }) {
  return (
    <div className="turn">
      {[0, 1, 2].map((i) => (
        <span key={i} className="tile">{turn[i] ? dartLabel(turn[i]) : '–'}</span>
      ))}
      <strong className={bust ? 'error' : ''}>{bust ? 'Bust' : turn.length > 0 ? `${turnSum}${unit}` : '\u00a0'}</strong>
    </div>
  )
}
