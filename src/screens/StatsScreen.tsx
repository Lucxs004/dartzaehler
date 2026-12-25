import { useEffect, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import Segmented from '../components/Segmented'
import { getMatchState } from '../logic/match'
import type { Id, Player, Tournament } from '../logic/model'
import { getCricketStats, getX01Stats, type Game } from '../logic/stats'
import { getTournamentState } from '../logic/tournament'
import { getAllDarts, getMatches, getPlayers, getTournaments } from '../storage/db'

const DAY = 24 * 60 * 60 * 1000

const number = (value: number | null, digits = 0) =>
  value === null ? '–' : value.toLocaleString('de', { minimumFractionDigits: digits, maximumFractionDigits: digits })
const percent = (value: number | null) => (value === null ? '–' : `${number(value * 100)} %`)
const average = (value: number | null) => (value === null ? '–' : `Ø ${number(value, 2)}`)
const wins = (won: number, played: number, rate: number | null) => (played ? `${won} von ${played} gewonnen · ${percent(rate)}` : '–')

type Row = [label: string, value: string]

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
  const [data, setData] = useState<{ players: Player[]; games: Game[]; tournaments: Tournament[]; champions: Map<Id, Id | null>; loadedAt: number }>()
  const [selectedId, setSelectedId] = useState<Id>()
  const [period, setPeriod] = useState<'all' | 'recent'>('all')
  const [tournamentId, setTournamentId] = useState<Id>('')

  useEffect(() => {
    void Promise.all([getPlayers(), getMatches(), getAllDarts(), getTournaments()]).then(([players, matches, darts, tournaments]) => {
      const games = matches
        .filter((m) => m.status === 'finished')
        .sort((a, b) => b.finishedAt! - a.finishedAt!)
        .map((match) => ({ match, darts: darts.filter((d) => d.matchId === match.id) }))
      const states = new Map(games.filter((g) => g.match.tournamentId).map((g) => [g.match.id, getMatchState(g.match, g.darts)]))
      const champions = new Map(tournaments.map((t) => [t.id, getTournamentState(t, matches, states).championId]))
      setData({ players, games, tournaments, champions, loadedAt: Date.now() })
    })
  }, [])

  if (!data) return <h1>Statistik</h1>
  const { players, games, tournaments, champions, loadedAt } = data
  const active = players.filter((p) => !p.deletedAt).sort((a, b) => a.name.localeCompare(b.name, 'de'))

  if (games.length === 0 || active.length === 0) {
    return (
      <>
        <h1>Statistik</h1>
        <p className="empty">Noch keine beendeten Spiele</p>
      </>
    )
  }

  const playerId = selectedId ?? active[0].id
  const filtered = games.filter(
    ({ match: m }) =>
      (period === 'all' || m.finishedAt! > loadedAt - 30 * DAY) && (!tournamentId || m.tournamentId === tournamentId),
  )
  const titles = tournaments.filter((t) => champions.get(t.id) === playerId && filtered.some(({ match: m }) => m.tournamentId === t.id)).length
  const s = getX01Stats(playerId, filtered)
  const c = getCricketStats(playerId, filtered)
  const name = (id: Id) => players.find((p) => p.id === id)?.name
  const x01Rows: Row[] = [
    ['Average', average(s.average)],
    ['Höchster Average in einem Spiel', average(s.bestAverage)],
    ['First-9-Average', average(s.first9Average)],
    ['Doppelquote', percent(s.checkoutRate)],
    ['Matches', wins(s.matchWins, s.matches, s.matchWinRate)],
    ['Legs', wins(s.legWins, s.legs, s.legWinRate)],
    ['Höchstes Finish', number(s.highestFinish)],
    ['Höchste Aufnahme', number(s.highestTurn)],
    ['Bestes Leg', s.bestLeg === null ? '–' : `${s.bestLeg} Darts`],
    ['Darts pro gewonnenem Leg', average(s.dartsPerLeg)],
    ['60+ / 100+ / 140+ / 180', Object.values(s.ranges).join(' / ')],
  ]
  const cricketRows: Row[] = [
    ['Marks pro Runde', average(c.marksPerRound)],
    ['Höchster Average in einem Spiel', average(c.bestMarksPerRound)],
    ['Beste Runde', c.bestRound === null ? '–' : `${c.bestRound} Marks`],
    ['Matches', wins(c.matchWins, c.matches, c.matchWinRate)],
    ['Legs', wins(c.legWins, c.legs, c.legWinRate)],
  ]

  return (
    <>
      <h1>Statistik</h1>
      <div className="columns">
        <section>
          <ul className="list">
            <li>
              <label>
                Spieler
                <select value={playerId} onChange={(e) => setSelectedId(e.target.value)}>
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
          <StatsList title="X01" rows={x01Rows} />
          <StatsList title="Cricket" rows={cricketRows} />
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
