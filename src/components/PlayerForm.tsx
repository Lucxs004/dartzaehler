import { useState, type FormEvent } from 'react'
import { isNameTaken } from '../logic/names'

interface Props {
  name?: string
  maxLength?: number
  /** Spieler oder Turniere, deren Namen schon vergeben sind. */
  others: { name: string }[]
  onSave: (name: string) => void
}

/** Namenseingabe im Sheet, zum Anlegen und Umbenennen. */
export default function PlayerForm({ name: initial = '', maxLength = 20, others, onSave }: Props) {
  const [name, setName] = useState(initial)
  const trimmed = name.trim()
  const taken = isNameTaken(trimmed, others)

  function submit(e: FormEvent) {
    e.preventDefault()
    if (trimmed && !taken) onSave(trimmed)
  }

  return (
    <form onSubmit={submit}>
      <input aria-label="Name" placeholder="Name" maxLength={maxLength} autoComplete="off" autoFocus value={name} onChange={(e) => setName(e.target.value)} />
      <p className="error" role="alert">
        {taken && 'Diesen Namen gibt es schon.'}
      </p>
      <button className="primary" disabled={!trimmed || taken}>
        Sichern
      </button>
    </form>
  )
}
