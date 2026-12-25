import type { ReactNode } from 'react'
import { CircleX, Slash, X } from 'lucide-react'
import { CRICKET_TARGETS } from '../logic/cricket'
import type { MatchState, PlayerState } from '../logic/match'
import type { Id } from '../logic/model'

function Mark({ count }: { count: number }) {
  if (count === 1) return <Slash aria-label="1 Mark" />
  if (count === 2) return <X aria-label="2 Marks" />
  if (count === 3) return <CircleX aria-label="geschlossen" />
  return null
}

interface Props {
  state: MatchState
  names: Map<Id, string>
  score: (player: PlayerState) => string
}

export default function CricketBoard({ state: { players, active }, names, score }: Props) {
  /** Eine Zeile: links das Zielfeld, danach die Spieler in Wurfreihenfolge. */
  const row = (target: string, cell: (p: PlayerState) => ReactNode) => (
    <>
      <th>{target}</th>
      {players.map((p, i) => (
        <td key={p.id} className={i === active ? 'active' : ''}>
          {cell(p)}
        </td>
      ))}
    </>
  )

  return (
    <table className="cricket">
      <tbody>
        <tr>
          {row('', (p) => (
            <>
              <span className="name">{names.get(p.id)}</span>
              <span className="rest">{p.cricket.score}</span>
              <small>{score(p)}</small>
            </>
          ))}
        </tr>
        {CRICKET_TARGETS.map((t) => (
          <tr key={t} className={players.every((p) => p.cricket.marks[t] === 3) ? 'closed' : ''}>
            {row(t === 25 ? 'Bull' : String(t), (p) => <Mark count={p.cricket.marks[t]} />)}
          </tr>
        ))}
        <tr className="marks">{row('Marks', (p) => p.turn.length > 0 && p.turnSum)}</tr>
      </tbody>
    </table>
  )
}
