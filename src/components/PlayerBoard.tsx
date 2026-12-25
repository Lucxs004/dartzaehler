import type { CSSProperties, ReactNode } from 'react'
import type { MatchState, PlayerState } from '../logic/match'
import { useScrollToActive } from './useScrollToActive'

/** Ab 9 Spielern: Die ersten 8 stehen wie immer in 2 Reihen zu 4, alle weiteren rechts daneben. */
function gridPlace(index: number, count: number): CSSProperties | undefined {
  if (count <= 8) return undefined
  const first = index < 8
  const columns = first ? 4 : Math.ceil((count - 8) / 2)
  const i = first ? index : index - 8
  return { gridRow: Math.floor(i / columns) + 1, gridColumn: (first ? 1 : 5) + (i % columns) }
}

interface Props {
  state: MatchState
  /** Inhalt eines Spielerfelds. */
  card: (player: PlayerState) => ReactNode
}

/** Spielerfelder bei X01. */
export default function PlayerBoard({ state: { players, active }, card }: Props) {
  const ref = useScrollToActive<HTMLOListElement>(players[active].id)

  return (
    <ol className="players" ref={ref}>
      {players.map((p, i) => (
        <li key={p.id} aria-current={i === active || undefined} style={gridPlace(i, players.length)}>
          {card(p)}
        </li>
      ))}
    </ol>
  )
}
