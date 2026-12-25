import type { CSSProperties, ReactNode } from 'react'
import { CircleX, Slash, X } from 'lucide-react'
import { CRICKET_TARGETS } from '../logic/cricket'
import type { MatchState, PlayerState } from '../logic/match'
import { useScrollToActive } from './useScrollToActive'

function Mark({ count }: { count: number }) {
  if (count === 1) return <Slash aria-label="1 Mark" />
  if (count === 2) return <X aria-label="2 Marks" />
  if (count === 3) return <CircleX aria-label="geschlossen" />
  return null
}

interface Props {
  state: MatchState
  /** Inhalt des Spielerfelds im Tabellenkopf. */
  card: (player: PlayerState) => ReactNode
}

export default function CricketBoard({ state: { players, active }, card }: Props) {
  const ref = useScrollToActive<HTMLDivElement>(players[active].id)

  /** Eine Zeile: links das Zielfeld, danach die Spieler in Wurfreihenfolge. */
  const row = (target: string, cell: (p: PlayerState) => ReactNode) => (
    <>
      <th>{target}</th>
      {players.map((p, i) => (
        <td key={p.id} aria-current={i === active || undefined}>
          {cell(p)}
        </td>
      ))}
    </>
  )

  return (
    <div className="cricket" ref={ref} style={{ '--players': players.length } as CSSProperties}>
      <table>
        <tbody>
          <tr>{row('', (p) => <div className="card">{card(p)}</div>)}</tr>
          {CRICKET_TARGETS.map((t) => (
            <tr key={t} className={players.every((p) => p.cricket.marks[t] === 3) ? 'closed' : ''}>
              {row(t === 25 ? 'Bull' : String(t), (p) => <Mark count={p.cricket.marks[t]} />)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
