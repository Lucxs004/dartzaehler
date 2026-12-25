import type { Pairing } from '../logic/bracket'
import type { Id, Playoff } from '../logic/model'
import type { TournamentState } from '../logic/tournament'

interface Props {
  state: TournamentState
  playoff: Playoff
  names: Map<Id, string>
  /** Gewonnene Legs oder Sets, sobald das Match der Paarung beendet ist. */
  score: (pairing: Pairing, playerId: Id) => number | undefined
  onSelect: (pairing: Pairing) => void
}

const RANKS = ['1. der Gruppe', '2. der Gruppe', '3. der Gruppe', '4. der Gruppe']

/** Tabelle, Endspiele und Gruppenspiele. */
export default function GroupView({ state, playoff, names, score, onSelect }: Props) {
  const { table, group, decider, bracket, thirdPlace, next } = state
  const hasSemifinal = playoff === 'semifinal'

  /** `open` beschriftet Plätze, die noch nicht feststehen. */
  const row = (pairing: Pairing, open: string[] = []) => {
    const [a, b] = pairing.players
    const name = (id: Id | null, k: number) => (
      <span className={id ? (id === pairing.winnerId ? 'won' : '') : 'open'}>{id ? names.get(id) : open[k]}</span>
    )
    return (
      <li key={pairing.players.join() + open.join()}>
        <button className={pairing === next ? 'match next' : 'match'} disabled={pairing.players.includes(null)} onClick={() => onSelect(pairing)}>
          {name(a, 0)}
          <span className="result">{a && b && pairing.winnerId ? `${score(pairing, a)}:${score(pairing, b)}` : '–'}</span>
          {name(b, 1)}
        </button>
      </li>
    )
  }

  const matchList = (title: string, rows: React.ReactNode) => (
    <>
      <h2 className="list-title">{title}</h2>
      <ul className="list">{rows}</ul>
    </>
  )

  return (
    <div className="columns">
      <section>
        <h2 className="list-title">Tabelle</h2>
        <table className="ranking">
          <thead>
            <tr>
              <th />
              <th>Spieler</th>
              <th>Spiele</th>
              <th>Siege</th>
              <th>Legs</th>
              <th>+/–</th>
            </tr>
          </thead>
          <tbody>
            {table.map((r, i) => (
              <tr key={r.playerId} className={playoff === 'final' && i < 2 ? 'won' : ''}>
                <td>{i + 1}</td>
                <td>{names.get(r.playerId)}</td>
                <td>{r.played}</td>
                <td>{r.wins}</td>
                <td>
                  {r.legsWon}:{r.legsLost}
                </td>
                <td>{(r.legsWon - r.legsLost).toLocaleString('de', { signDisplay: 'exceptZero' })}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {decider &&
          matchList(
            'Gleichstand: Entscheidungsleg',
            <li>
              <button className={decider === next ? 'next' : ''} onClick={() => onSelect(decider)}>
                {decider.players.map((id) => names.get(id!)).join(', ')}
              </button>
            </li>,
          )}
        {hasSemifinal && matchList('Halbfinale', bracket[0].map((p, i) => row(p, i === 0 ? [RANKS[0], RANKS[3]] : [RANKS[1], RANKS[2]])))}
        {thirdPlace && matchList('Spiel um Platz 3', row(thirdPlace, hasSemifinal ? ['Verlierer 1', 'Verlierer 2'] : RANKS.slice(2)))}
        {bracket.length > 0 && matchList('Finale', row(bracket.at(-1)![0], hasSemifinal ? ['Sieger 1', 'Sieger 2'] : RANKS))}
      </section>
      <section>{matchList('Gruppenspiele', group.map((p) => row(p)))}</section>
    </div>
  )
}
