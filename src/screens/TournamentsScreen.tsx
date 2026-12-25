import { useEffect, useState } from 'react'
import { ChevronRight, Plus } from 'lucide-react'
import { getBracket } from '../logic/bracket'
import type { Id, Match, Tournament } from '../logic/model'
import { getMatches, getPlayers, getTournaments } from '../storage/db'

export default function TournamentsScreen({ onNew, onOpen }: { onNew: () => void; onOpen: (id: Id) => void }) {
  const [data, setData] = useState<{ tournaments: Tournament[]; matches: Match[]; names: Map<Id, string> }>()

  useEffect(() => {
    void Promise.all([getTournaments(), getMatches(), getPlayers()]).then(([tournaments, matches, players]) =>
      setData({ tournaments: tournaments.sort((a, b) => b.createdAt - a.createdAt), matches, names: new Map(players.map((p) => [p.id, p.name])) }),
    )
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
            const { winnerId } = getBracket(t, data.matches).at(-1)![0]
            return (
              <li key={t.id}>
                <button onClick={() => onOpen(t.id)}>
                  <span>
                    {t.name}
                    <small>{winnerId ? `${data.names.get(winnerId)} gewinnt` : 'läuft'}</small>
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
