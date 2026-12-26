import type { ReactNode } from 'react'
import type { Pairing } from '../logic/bracket'
import type { Id, Playoff } from '../logic/model'
import type { GroupState, TournamentState } from '../logic/tournament'

interface Props {
  state: TournamentState
  playoff: Playoff
  /** Ligaphase mit ausgelosten Gegnern. */
  league?: boolean
  names: Map<Id, string>
  /** Gewonnene Legs oder Sets, sobald das Match der Paarung beendet ist. */
  score: (pairing: Pairing, playerId: Id) => number | undefined
  onSelect: (pairing: Pairing) => void
}

/** Beschriftung der Setzliste, solange die Tabelle noch offen ist. */
const RANKS = ['1. der Gruppe', '2. der Gruppe', '3. der Gruppe', '4. der Gruppe']
const RANKS_LEAGUE = RANKS.map((rank) => rank.replace('Gruppe', 'Tabelle'))
const RANKS_TWO = ['1. Gruppe A', '1. Gruppe B', '2. Gruppe A', '2. Gruppe B']

/** Tabellen, Endspiele und Gruppenspiele. */
export default function GroupView({ state, playoff, league, names, score, onSelect }: Props) {
  const { groups, bracket, thirdPlace, next } = state
  const two = groups.length > 1
  const ranks = two ? RANKS_TWO : league ? RANKS_LEAGUE : RANKS
  const hasSemifinal = playoff === 'semifinal'
  /** So viele kommen je Gruppe weiter. */
  const qualified = { none: 0, final: 2, semifinal: 4 }[playoff] / groups.length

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

  const matchList = (title: string, rows: ReactNode) => (
    <>
      <h2 className="list-title">{title}</h2>
      <ul className="list">{rows}</ul>
    </>
  )

  const groupName = (i: number) => (two ? ` Gruppe ${'AB'[i]}` : '')

  const tableView = ({ table, decider }: GroupState, i: number) => (
    <>
      <h2 className="list-title">Tabelle{league ? `: Die besten ${qualified} kommen weiter` : groupName(i)}</h2>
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
          {table.map((r, k) => (
            <tr key={r.playerId} className={qualified < table.length && k < qualified ? 'won' : ''}>
              <td>{k + 1}</td>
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
    </>
  )

  const semifinals = hasSemifinal && matchList('Halbfinale', bracket[0].map((p, i) => row(p, i === 0 ? [ranks[0], ranks[3]] : [ranks[1], ranks[2]])))
  const third = thirdPlace && matchList('Spiel um Platz 3', row(thirdPlace, hasSemifinal ? ['Verlierer 1', 'Verlierer 2'] : ranks.slice(2)))
  const final = bracket.length > 0 && matchList('Finale', row(bracket.at(-1)![0], hasSemifinal ? ['Sieger 1', 'Sieger 2'] : ranks))
  const matchesView = ({ pairings }: GroupState, i: number) => matchList(league ? 'Ligaspiele (ausgelost)' : `Gruppenspiele${groupName(i)}`, pairings.map((p) => row(p)))

  if (two) {
    return (
      <div className="columns">
        {groups.map((g, i) => (
          <section key={i}>{tableView(g, i)}</section>
        ))}
        <section>{semifinals || third}</section>
        <section>
          {semifinals && third}
          {final}
        </section>
        {groups.map((g, i) => (
          <section key={i}>{matchesView(g, i)}</section>
        ))}
      </div>
    )
  }

  return (
    <div className="columns">
      <section>
        {tableView(groups[0], 0)}
        {semifinals}
        {third}
        {final}
      </section>
      <section>{matchesView(groups[0], 0)}</section>
    </div>
  )
}
