import { useEffect, useState } from 'react'
import { ChevronRight, Plus } from 'lucide-react'
import type { Id, Match } from '../logic/model'
import { getMatches, getPlayers } from '../storage/db'

export default function PlayScreen({ onNew, onOpen }: { onNew: () => void; onOpen: (matchId: Id) => void }) {
  const [open, setOpen] = useState<Match[]>([])
  const [names, setNames] = useState(new Map<Id, string>())

  useEffect(() => {
    void Promise.all([getMatches(), getPlayers()]).then(([matches, players]) => {
      setNames(new Map(players.map((p) => [p.id, p.name])))
      setOpen(matches.filter((m) => m.status === 'running' || m.status === 'paused').sort((a, b) => b.createdAt - a.createdAt))
    })
  }, [])

  return (
    <>
      <h1>Spielen</h1>
      <ul className="list">
        <li>
          <button className="accent" onClick={onNew}>
            <span>Neues Spiel</span>
            <Plus aria-hidden />
          </button>
        </li>
      </ul>
      {open.length > 0 && (
        <>
          <h2 className="list-title">Fortsetzen</h2>
          <ul className="list">
            {open.map((m) => (
              <li key={m.id}>
                <button onClick={() => onOpen(m.id)}>
                  <span>
                    {m.playerIds.map((id) => names.get(id)).join(', ')}
                    <small>
                      {m.config.mode === 'x01' ? m.config.startScore : 'Cricket'} · {new Date(m.createdAt).toLocaleDateString('de')}
                    </small>
                  </span>
                  <ChevronRight aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}
