import { useEffect, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import type { Id, Tournament } from '../logic/model'
import { getTournamentState } from '../logic/tournament'
import { getFinalStates, getMatches, getPlayers, getTournaments } from '../storage/db'
import Sheet from './Sheet'

interface Entry {
  tournament: Tournament
  champion?: string
}

/** Die letzten offenen Turniere zum Fortsetzen, alle weiteren und beendeten im Sheet. */
export default function RecentTournaments({ onOpen }: { onOpen: (id: Id) => void }) {
  const [entries, setEntries] = useState<Entry[]>([]) // neueste zuerst
  const [showAll, setShowAll] = useState(false)

  useEffect(() => {
    void Promise.all([getTournaments(), getMatches(), getPlayers()]).then(async ([tournaments, matches, players]) => {
      const states = await getFinalStates(matches.filter((m) => m.tournamentId))
      const champion = (t: Tournament) => players.find((p) => p.id === getTournamentState(t, matches, states).championId)?.name
      setEntries(tournaments.sort((a, b) => b.createdAt - a.createdAt).map((t) => ({ tournament: t, champion: champion(t) })))
    })
  }, [])

  const recent = entries.filter((e) => !e.champion).slice(0, 3)
  const row = ({ tournament: t, champion }: Entry) => (
    <li key={t.id}>
      <button onClick={() => onOpen(t.id)}>
        <span>
          {t.name}
          <small>
            {champion ? `${champion} gewinnt` : 'läuft'} · {new Date(t.createdAt).toLocaleDateString('de')}
          </small>
        </span>
        <ChevronRight aria-hidden />
      </button>
    </li>
  )

  if (entries.length === 0) return null
  return (
    <>
      {recent.length > 0 && <h2 className="list-title">Offene Turniere fortsetzen</h2>}
      <ul className="list">
        {recent.map(row)}
        {entries.length > recent.length && (
          <li>
            <button className="accent" onClick={() => setShowAll(true)}>
              <span>Alle Turniere</span>
              <ChevronRight aria-hidden />
            </button>
          </li>
        )}
      </ul>
      {showAll && (
        <Sheet title="Alle Turniere" closeLabel="Schließen" onClose={() => setShowAll(false)}>
          <ul className="list">{entries.map(row)}</ul>
        </Sheet>
      )}
    </>
  )
}
