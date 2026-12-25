import { useState, type FormEvent } from 'react'
import type { Player } from '../logic/model'

interface Props {
  name?: string
  /** Spieler, deren Namen schon vergeben sind. */
  others: Player[]
  onSave: (name: string) => void
}

/** Namenseingabe im Sheet, zum Anlegen und Umbenennen. */
export default function PlayerForm({ name: initial = '', others, onSave }: Props) {
  const [name, setName] = useState(initial)
  const trimmed = name.trim()
  const taken = others.some((p) => p.name.toLowerCase() === trimmed.toLowerCase())

  function submit(e: FormEvent) {
    e.preventDefault()
    if (trimmed && !taken) onSave(trimmed)
  }

  return (
    <form onSubmit={submit}>
      <input aria-label="Name" placeholder="Name" maxLength={20} autoComplete="off" autoFocus value={name} onChange={(e) => setName(e.target.value)} />
      <p className="error" role="alert">
        {taken && 'Diesen Namen gibt es schon.'}
      </p>
      <button className="primary" disabled={!trimmed || taken}>
        Sichern
      </button>
    </form>
  )
}
