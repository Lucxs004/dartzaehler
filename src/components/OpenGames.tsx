import { ChevronRight } from 'lucide-react'
import type { Id, Match } from '../logic/model'

interface Props {
  matches: Match[]
  name: (playerId: Id) => string | undefined
  onOpen: (matchId: Id) => void
}

/** Pausierte und unterbrochene Spiele zum Fortsetzen. */
export default function OpenGames({ matches, name, onOpen }: Props) {
  if (matches.length === 0) return null
  return (
    <>
      <h2 className="list-title">Offene Spiele fortsetzen</h2>
      <ul className="list">
        {matches.map((m) => (
          <li key={m.id}>
            <button onClick={() => onOpen(m.id)}>
              <span>
                {m.playerIds.map(name).join(', ')}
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
  )
}
