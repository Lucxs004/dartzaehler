import { useEffect, useState } from 'react'
import { ChevronRight, Plus } from 'lucide-react'
import type { Id, Tournament } from '../logic/model'
import { getTournamentState } from '../logic/tournament'
import { getFinalStates, getMatches, getPlayers, getTournaments } from '../storage/db'

export default function TournamentsScreen({ onNew, onOpen }: { onNew: () => void; onOpen: (id: Id) => void }) {
  const [data, setData] = useState<{ tournaments: Tournament[]; champions: Map<Id, string | undefined> }>()

  useEffect(() => {
    void Promise.all([getTournaments(), getMatches(), getPlayers()]).then(async ([tournaments, matches, players]) => {
      const states = await getFinalStates(matches.filter((m) => m.tournamentId))
      const champion = (t: Tournament) => players.find((p) => p.id === getTournamentState(t, matches, states).championId)?.name
      setData({ tournaments: tournaments.sort((a, b) => b.createdAt - a.createdAt), champions: new Map(tournaments.map((t) => [t.id, champion(t)])) })
    })
  }, [])

  return (
    <>
      <h1>Turnier</h1>
      <ul className="list">
        <li>
          <button className="accent" onClick={onNew}>
            <span>Neues Turnier</span>
            <Plus aria-hidden />
          </button>
        </li>
      </ul>
      {data && data.tournaments.length > 0 && (
        <ul className="list">
          {data.tournaments.map((t) => {
            const champion = data.champions.get(t.id)
            return (
              <li key={t.id}>
                <button onClick={() => onOpen(t.id)}>
                  <span>
                    {t.name}
                    <small>{champion ? `${champion} gewinnt` : 'läuft'}</small>
                  </span>
                  <ChevronRight aria-hidden />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
