import { formatAverage, type MatchState } from '../logic/match'
import type { Id } from '../logic/model'

interface Props {
  state: MatchState
  names: Map<Id, string>
  showSets: boolean
  onRematch: () => void
  onExit: () => void
  onUndo: () => void
}

export default function MatchSummary({ state, names, showSets, onRematch, onExit, onUndo }: Props) {
  return (
    <>
      <h1>{names.get(state.winnerId!)} gewinnt</h1>
      <table className="summary">
        <thead>
          <tr>
            <th>Spieler</th>
            <th>{showSets ? 'Sets' : 'Legs'}</th>
            <th>Average</th>
            <th>Höchste</th>
          </tr>
        </thead>
        <tbody>
          {state.players.map((p) => (
            <tr key={p.id} className={p.id === state.winnerId ? 'winner' : ''}>
              <th scope="row">{names.get(p.id)}</th>
              <td>{showSets ? p.sets : p.legs}</td>
              <td>{formatAverage(p)}</td>
              <td>{p.highestTurn}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <button className="primary wide" onClick={onRematch}>
        Revanche
      </button>
      <button className="wide" onClick={onExit}>
        Fertig
      </button>
      <button className="wide" onClick={onUndo}>
        Letzten Dart zurücknehmen
      </button>
    </>
  )
}
