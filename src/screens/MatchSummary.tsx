import { useState } from 'react'
import Sheet from '../components/Sheet'
import { formatAverage, type MatchState } from '../logic/match'
import type { Id } from '../logic/model'

interface Props {
  cricket: boolean
  state: MatchState
  names: Map<Id, string>
  showSets: boolean
  onPlayOn?: () => void
  onRematch: () => void
  onExit: () => void
  onUndo: () => void
  onDiscard: () => void
}

export default function MatchSummary({ cricket, state, names, showSets, onPlayOn, onRematch, onExit, onUndo, onDiscard }: Props) {
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const { places, players } = state
  const placed = places.map((id) => players.find((p) => p.id === id)!)
  const ranking = [...placed, ...players.filter((p) => !places.includes(p.id))]
  // Mit nur einem offenen Spieler steht auch der letzte Platz fest.
  const hasPlace = (i: number) => i < places.length || places.length === players.length - 1

  return (
    <>
      <h1>{names.get(places[0])} gewinnt</h1>
      <table className="summary">
        <thead>
          <tr>
            <th>Spieler</th>
            <th>{showSets ? 'Sets' : 'Legs'}</th>
            <th>{cricket ? 'Marks/Runde' : 'Average'}</th>
            <th>{cricket ? 'Beste Runde' : 'Höchste'}</th>
          </tr>
        </thead>
        <tbody>
          {ranking.map((p, i) => (
            <tr key={p.id} className={i === 0 ? 'winner' : ''}>
              <th scope="row">
                {players.length > 2 && (hasPlace(i) ? `${i + 1}. ` : '– ')}
                {names.get(p.id)}
              </th>
              <td>{showSets ? p.sets : p.legs}</td>
              <td>{formatAverage(p)}</td>
              <td>{p.highestTurn}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {onPlayOn && (
        <button className="wide" onClick={onPlayOn}>
          Um Platz {places.length + 1} weiterspielen
        </button>
      )}
      <button className="primary wide" onClick={onRematch}>
        Revanche
      </button>
      <button className="wide" onClick={onExit}>
        Fertig
      </button>
      <button className="wide" onClick={onUndo}>
        Letzten Dart zurücknehmen
      </button>
      <button className="wide danger" onClick={() => setConfirmDiscard(true)}>
        Spiel verwerfen
      </button>
      {confirmDiscard && (
        <Sheet title="Spiel verwerfen?" onClose={() => setConfirmDiscard(false)}>
          <p>Es verschwindet endgültig aus Verlauf und Statistik.</p>
          <button className="danger" onClick={onDiscard}>
            Verwerfen
          </button>
        </Sheet>
      )}
    </>
  )
}
