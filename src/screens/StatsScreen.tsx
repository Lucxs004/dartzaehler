import { useEffect, useState } from 'react'
import HistoryList, { type HistoryEntry } from '../components/HistoryList'
import OpenGames from '../components/OpenGames'
import Segmented from '../components/Segmented'
import { getMatchState, getOpenMatches } from '../logic/match'
import type { Id, Match, Player, Tournament } from '../logic/model'
import type { Game } from '../logic/stats'
import { getTournamentState } from '../logic/tournament'
import { getAllDarts, getMatches, getPlayers, getTournaments } from '../storage/db'
import { getCricketRows, getX01Rows, number, type Row } from '../statsRows'
import TournamentStats from './TournamentStats'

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

const date = (time: number) => new Date(time).toLocaleDateString('de')

interface Props {
  /** Gesetzt, solange die Gesamtstatistik dieses Turniers offen ist. */
  tournamentId?: Id
  onOpen: (matchId: Id) => void
  onOpenTournament: (id: Id | undefined) => void
}

export default function StatsScreen({ tournamentId, onOpen, onOpenTournament }: Props) {
  const [data, setData] = useState<{ players: Player[]; games: Game[]; open: Match[]; tournaments: Tournament[]; champions: Map<Id, Id | null>; loadedAt: number }>()
  const [selectedId, setSelectedId] = useState(() => localStorage.getItem(PLAYER_KEY))
  const [period, setPeriod] = useState<'all' | 'recent'>('all')
  const [filter, setFilter] = useState<'all' | 'single' | 'tournaments' | Id>('all')

  useEffect(() => {
    void Promise.all([getPlayers(), getMatches(), getAllDarts(), getTournaments()]).then(([players, matches, darts, tournaments]) => {
      const games = matches
        .filter((m) => m.status === 'finished')
        .sort((a, b) => b.finishedAt! - a.finishedAt!)
        .map((match) => ({ match, darts: darts.filter((d) => d.matchId === match.id) }))
      const open = getOpenMatches(matches)
      const states = new Map(games.filter((g) => g.match.tournamentId).map((g) => [g.match.id, getMatchState(g.match, g.darts)]))
      const champions = new Map(tournaments.map((t) => [t.id, getTournamentState(t, matches, states).championId]))
      tournaments.sort((a, b) => b.createdAt - a.createdAt)
      setData({ players, games, open, tournaments, champions, loadedAt: Date.now() })
    })
  }, [])

  if (!data) return <h1>Statistik</h1>
  const { players, games, open, tournaments, champions, loadedAt } = data
  const active = players.filter((p) => !p.deletedAt).sort((a, b) => a.name.localeCompare(b.name, 'de'))

  const name = (id: Id) => players.find((p) => p.id === id)?.name
  const entry = ({ match: m }: Game): HistoryEntry => ({
    id: m.id,
    title: `${name(m.winnerId!)} gewinnt`,
    details: [m.playerIds.map(name).join(', '), m.config.mode === 'x01' ? m.config.startScore : 'Cricket', date(m.finishedAt!)],
  })
  const gamesOf = (id: Id) => games.filter(({ match: m }) => m.tournamentId === id)

  const opened = tournaments.find((t) => t.id === tournamentId)
  if (opened && gamesOf(opened.id).length > 0) {
    const own = gamesOf(opened.id)
    return (
      <TournamentStats
        tournament={opened}
        games={own}
        entries={own.map(entry)}
        championId={champions.get(opened.id) ?? null}
        name={name}
        onOpen={onOpen}
        onExit={() => onOpenTournament(undefined)}
      />
    )
  }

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

  // Spiele gelöschter Turniere zählen als Einzelspiele, sonst fehlten sie im Verlauf
  const isSingle = ({ match: m }: Game) => !tournaments.some((t) => t.id === m.tournamentId)
  const singles = games.filter(isSingle)
  const history = tournaments.flatMap((t): HistoryEntry[] => {
    const count = gamesOf(t.id).length
    const champion = champions.get(t.id)
    if (count === 0) return []
    return [{ id: t.id, title: t.name, details: [champion ? `${name(champion)} gewinnt` : 'läuft', count === 1 ? '1 Spiel' : `${count} Spiele`, date(t.createdAt)] }]
  })

  const matchesFilter = (g: Game) =>
    filter === 'all' || (filter === 'single' ? isSingle(g) : filter === 'tournaments' ? !isSingle(g) : g.match.tournamentId === filter)
  const filtered = games.filter((g) => (period === 'all' || g.match.finishedAt! > loadedAt - 30 * DAY) && matchesFilter(g))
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
                  Spiele
                  <select value={filter} onChange={(e) => setFilter(e.target.value)}>
                    <option value="all">Alle Spiele</option>
                    <option value="single">Einzelspiele</option>
                    <option value="tournaments">Alle Turniere</option>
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
          {tournaments.length > 0 && filter !== 'single' && <StatsList title="Turniere" rows={[['Turniersiege', number(titles)]]} />}
          <StatsList title="X01" rows={getX01Rows(playerId, filtered)} />
          <StatsList title="Cricket" rows={getCricketRows(playerId, filtered)} />
        </section>

        <section>
          <HistoryList title="Einzelspiele" entries={singles.map(entry)} limit={5} onOpen={onOpen} />
          <HistoryList title="Turniere" entries={history} limit={5} onOpen={onOpenTournament} />
        </section>
      </div>
    </>
  )
}
