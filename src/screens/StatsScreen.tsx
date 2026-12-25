import { useEffect, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import Segmented from '../components/Segmented'
import type { Id, Player } from '../logic/model'
import { getCricketStats, getX01Stats, type Game } from '../logic/stats'
import { getAllDarts, getMatches, getPlayers } from '../storage/db'

const DAY = 24 * 60 * 60 * 1000

const number = (value: number | null, digits = 0) =>
  value === null ? '–' : value.toLocaleString('de', { minimumFractionDigits: digits, maximumFractionDigits: digits })
const percent = (value: number | null) => (value === null ? '–' : `${number(value * 100)} %`)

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
  const [data, setData] = useState<{ players: Player[]; games: Game[]; loadedAt: number }>()
  const [selectedId, setSelectedId] = useState<Id>()
  const [period, setPeriod] = useState<'all' | 'recent'>('all')

  useEffect(() => {
    void Promise.all([getPlayers(), getMatches(), getAllDarts()]).then(([players, matches, darts]) => {
      const games = matches
        .filter((m) => m.status === 'finished')
        .sort((a, b) => b.finishedAt! - a.finishedAt!)
        .map((match) => ({ match, darts: darts.filter((d) => d.matchId === match.id) }))
      setData({ players, games, loadedAt: Date.now() })
    })
  }, [])

  if (!data) return <h1>Statistik</h1>
  const { players, games, loadedAt } = data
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
  const filtered = period === 'all' ? games : games.filter((g) => g.match.finishedAt! > loadedAt - 30 * DAY)
  const s = getX01Stats(playerId, filtered)
  const c = getCricketStats(playerId, filtered)
  const name = (id: Id) => players.find((p) => p.id === id)?.name
  const x01Rows: Row[] = [
    ['Average', number(s.average, 1)],
    ['First-9-Average', number(s.first9Average, 1)],
    ['Doppelquote', percent(s.checkoutRate)],
    ['Matches', `${s.matches} · ${percent(s.matchWinRate)} gewonnen`],
    ['Legs', `${s.legs} · ${percent(s.legWinRate)} gewonnen`],
    ['Höchstes Finish', number(s.highestFinish)],
    ['Höchste Aufnahme', number(s.highestTurn)],
    ['Bestes Leg', s.bestLeg === null ? '–' : `${s.bestLeg} Darts`],
    ['Darts pro gewonnenem Leg', number(s.dartsPerLeg, 1)],
    ['60+ / 100+ / 140+ / 180', Object.values(s.ranges).join(' / ')],
  ]
  const cricketRows: Row[] = [
    ['Marks pro Runde', number(c.marksPerRound, 1)],
    ['Beste Runde', c.bestRound === null ? '–' : `${c.bestRound} Marks`],
    ['Matches', `${c.matches} · ${percent(c.matchWinRate)} gewonnen`],
    ['Legs', `${c.legs} · ${percent(c.legWinRate)} gewonnen`],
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
          </ul>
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
