import { useEffect, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import OpenGames from '../components/OpenGames'
import Segmented from '../components/Segmented'
import { getMatchState } from '../logic/match'
import type { Id, Match, Player, Tournament } from '../logic/model'
import type { Game } from '../logic/stats'
import { getTournamentState } from '../logic/tournament'
import { getAllDarts, getMatches, getPlayers, getTournaments } from '../storage/db'
import { getCricketRows, getX01Rows, number, type Row } from '../statsRows'

/** Zuletzt gewählter Spieler, bleibt auch nach dem Schließen der App erhalten. */
const PLAYER_KEY = 'statsPlayer'
const DAY = 24 * 60 * 60 * 1000

function StatsList({ title, rows }: { title: string; rows: Row[] }) {
  return (
    <>
      <h2 className="list-title">{title}</h2>
      <dl className="list">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </>
  )
}

export default function StatsScreen({ onOpen }: { onOpen: (matchId: Id) => void }) {
  const [data, setData] = useState<{ players: Player[]; games: Game[]; open: Match[]; tournaments: Tournament[]; champions: Map<Id, Id | null>; loadedAt: number }>()
  const [selectedId, setSelectedId] = useState(() => localStorage.getItem(PLAYER_KEY))
  const [period, setPeriod] = useState<'all' | 'recent'>('all')
  const [tournamentId, setTournamentId] = useState<Id>('')

  useEffect(() => {
    void Promise.all([getPlayers(), getMatches(), getAllDarts(), getTournaments()]).then(([players, matches, darts, tournaments]) => {
      const games = matches
        .filter((m) => m.status === 'finished')
        .sort((a, b) => b.finishedAt! - a.finishedAt!)
        .map((match) => ({ match, darts: darts.filter((d) => d.matchId === match.id) }))
      const open = matches
        .filter((m) => m.status === 'running' || m.status === 'paused')
        .sort((a, b) => b.createdAt - a.createdAt)
      const states = new Map(games.filter((g) => g.match.tournamentId).map((g) => [g.match.id, getMatchState(g.match, g.darts)]))
      const champions = new Map(tournaments.map((t) => [t.id, getTournamentState(t, matches, states).championId]))
      setData({ players, games, open, tournaments, champions, loadedAt: Date.now() })
    })
  }, [])

  if (!data) return <h1>Statistik</h1>
  const { players, games, open, tournaments, champions, loadedAt } = data
  const active = players.filter((p) => !p.deletedAt).sort((a, b) => a.name.localeCompare(b.name, 'de'))

  const name = (id: Id) => players.find((p) => p.id === id)?.name
  const openGames = <OpenGames matches={open} name={name} onOpen={onOpen} />

  if (games.length === 0 || active.length === 0) {
    return (
      <>
        <h1>Statistik</h1>
        {openGames}
        <p className="empty">Noch keine beendeten Spiele</p>
      </>
    )
  }

  const playerId = (active.find((p) => p.id === selectedId) ?? active[0]).id

  function select(id: Id) {
    setSelectedId(id)
    localStorage.setItem(PLAYER_KEY, id)
  }

  const filtered = games.filter(
    ({ match: m }) =>
      (period === 'all' || m.finishedAt! > loadedAt - 30 * DAY) && (!tournamentId || m.tournamentId === tournamentId),
  )
  const titles = tournaments.filter((t) => champions.get(t.id) === playerId && filtered.some(({ match: m }) => m.tournamentId === t.id)).length

  return (
    <>
      <h1>Statistik</h1>
      <div className="columns">
        <section>
          {openGames}
          <ul className="list">
            <li>
              <label>
                Spieler
                <select value={playerId} onChange={(e) => select(e.target.value)}>
                  {active.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
            </li>
            <li>
              <Segmented label="Zeitraum" options={{ all: 'Gesamt', recent: 'Letzte 30 Tage' }} value={period} onChange={setPeriod} />
            </li>
            {tournaments.length > 0 && (
              <li>
                <label>
                  Turnier
                  <select value={tournamentId} onChange={(e) => setTournamentId(e.target.value)}>
                    <option value="">Alle Spiele</option>
                    {tournaments.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </label>
              </li>
            )}
          </ul>
          {tournaments.length > 0 && <StatsList title="Turniere" rows={[['Turniersiege', number(titles)]]} />}
          <StatsList title="X01" rows={getX01Rows(playerId, filtered)} />
          <StatsList title="Cricket" rows={getCricketRows(playerId, filtered)} />
        </section>

        <section>
          <h2 className="list-title">Verlauf</h2>
          <ul className="list">
            {games.map(({ match: m }) => (
              <li key={m.id}>
                <button onClick={() => onOpen(m.id)}>
                  <span>
                    {name(m.winnerId!)} gewinnt
                    <small>
                      {m.playerIds.map(name).join(', ')} · {m.config.mode === 'x01' ? m.config.startScore : 'Cricket'} ·{' '}
                      {new Date(m.finishedAt!).toLocaleDateString('de')}
                    </small>
                  </span>
                  <ChevronRight aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}
