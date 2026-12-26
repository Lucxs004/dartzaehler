import { Trophy } from 'lucide-react'
import HistoryList, { type HistoryEntry } from '../components/HistoryList'
import StatsTable from '../components/StatsTable'
import type { Id, Tournament } from '../logic/model'
import { rankByAverage, type Game } from '../logic/stats'
import { getCricketRows, getX01Rows } from '../statsRows'

interface Props {
  tournament: Tournament
  games: Game[] // beendete Spiele dieses Turniers
  entries: HistoryEntry[]
  championId: Id | null
  name: (playerId: Id) => string | undefined
  onOpen: (matchId: Id) => void
  onExit: () => void
}

/** Gesamtstatistik eines Turniers: alle Spieler nebeneinander, der beste Average links. */
export default function TournamentStats({ tournament, games, entries, championId, name, onOpen, onExit }: Props) {
  const getRows = tournament.config.mode === 'cricket' ? getCricketRows : getX01Rows
  return (
    <div className="tournament tournament-stats">
      <header>
        <button className="back" onClick={onExit}>
          Zurück
        </button>
        <h1>{tournament.name}</h1>
      </header>
      {championId ? (
        <p className="champion">
          <Trophy aria-hidden /> {name(championId)} gewinnt das Turnier
        </p>
      ) : (
        <p className="list-title">Turnier läuft noch</p>
      )}
      <StatsTable playerIds={rankByAverage(games)} getRows={(id) => getRows(id, games, 'tournament')} header={name} />
      <HistoryList title="Spiele" entries={entries} onOpen={onOpen} />
    </div>
  )
}
