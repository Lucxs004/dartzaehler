import { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import type { Id } from '../logic/model'

export interface HistoryEntry {
  id: Id
  title: string
  details: (string | number)[]
}

interface Props {
  title: string
  entries: HistoryEntry[] // neueste zuerst
  /** So viele sind zu sehen, bis alle aufgeklappt werden. */
  limit?: number
  onOpen: (id: Id) => void
}

export default function HistoryList({ title, entries, limit = Infinity, onOpen }: Props) {
  const [showAll, setShowAll] = useState(false)
  if (entries.length === 0) return null
  return (
    <>
      <h2 className="list-title">{title}</h2>
      <ul className="list">
        {(showAll ? entries : entries.slice(0, limit)).map((e) => (
          <li key={e.id}>
            <button onClick={() => onOpen(e.id)}>
              <span>
                {e.title}
                <small>{e.details.join(' · ')}</small>
              </span>
              <ChevronRight aria-hidden />
            </button>
          </li>
        ))}
        {!showAll && entries.length > limit && (
          <li>
            <button className="accent" onClick={() => setShowAll(true)}>
              Alle {entries.length} anzeigen
            </button>
          </li>
        )}
      </ul>
    </>
  )
}
