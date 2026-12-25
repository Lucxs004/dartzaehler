import { useState } from 'react'
import Sheet from '../components/Sheet'
import { formatAverage, type MatchState } from '../logic/match'
import type { Id } from '../logic/model'
import type { Game } from '../logic/stats'
import { getCricketRows, getX01Rows } from '../statsRows'

interface Props {
  game: Game
  state: MatchState
  winnerId: Id
  corrected: boolean
  names: Map<Id, string>
  showSets: boolean
  onPlayOn?: () => void
  onRematch?: () => void
  onExit: () => void
  onUndo?: () => void
  onDiscard?: () => void
}

export default function MatchSummary({ game, state, winnerId, corrected, names, showSets, onPlayOn, onRematch, onExit, onUndo, onDiscard }: Props) {
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const { places, players } = state
  const cricket = game.match.config.mode === 'cricket'
  const order = [...new Set([winnerId, ...places, ...players.map((p) => p.id)])]
  const ranking = order.map((id) => players.find((p) => p.id === id)!)
  const stats = ranking.map((p) => (cricket ? getCricketRows : getX01Rows)(p.id, [game], true))
  // Mit nur einem offenen Spieler steht auch der letzte Platz fest.
  const hasPlace = (i: number) => i < places.length || places.length === players.length - 1

  return (
    <>
      <h1>{names.get(winnerId)} gewinnt</h1>
      {corrected && <p className="list-title">Sieger nachträglich korrigiert</p>}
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
      {onRematch && (
        <button className="primary wide" onClick={onRematch}>
          Revanche
        </button>
      )}
      <button className={onRematch ? 'wide' : 'primary wide'} onClick={onExit}>
        Fertig
      </button>
      {onUndo && (
        <button className="wide" onClick={onUndo}>
          Letzten Dart zurücknehmen
        </button>
      )}
      {onDiscard && (
        <button className="wide danger" onClick={() => setConfirmDiscard(true)}>
          Spiel verwerfen
        </button>
      )}
      <h2 className="list-title">Statistik dieses Spiels</h2>
      <div className="match-stats">
        <table className="summary">
          <thead>
            <tr>
              <th></th>
              {ranking.map((p) => (
                <th key={p.id}>{names.get(p.id)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {stats[0].map(([label], row) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                {stats.map((rows, i) => (
                  <td key={ranking[i].id}>{rows[row][1]}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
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
