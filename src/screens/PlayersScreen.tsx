import { useEffect, useState, type FormEvent } from 'react'
import { ChevronRight, Plus } from 'lucide-react'
import BackupSection from '../components/BackupSection'
import Sheet from '../components/Sheet'
import type { Player } from '../logic/model'
import { getPlayers, newId, savePlayer } from '../storage/db'

export default function PlayersScreen() {
  const [allPlayers, setAllPlayers] = useState<Player[]>([])
  const [editing, setEditing] = useState<Player | 'new'>()
  const players = allPlayers.filter((p) => !p.deletedAt).sort((a, b) => a.name.localeCompare(b.name, 'de'))

  const load = () => void getPlayers().then(setAllPlayers)
  useEffect(load, [])

  async function save(player: Player) {
    await savePlayer(player)
    setEditing(undefined)
    setAllPlayers(await getPlayers())
  }

  return (
    <>
      <h1>Spieler</h1>
      {players.length > 0 && (
        <ul className="list">
          {players.map((p) => (
            <li key={p.id}>
              <button onClick={() => setEditing(p)}>
                <span>{p.name}</span>
                <ChevronRight aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      <ul className="list">
        <li>
          <button className="accent" onClick={() => setEditing('new')}>
            <span>Spieler hinzufügen</span>
            <Plus aria-hidden />
          </button>
        </li>
      </ul>
      <BackupSection onRestored={load} />
      {editing && (
        <PlayerSheet
          player={editing === 'new' ? undefined : editing}
          others={players.filter((p) => p !== editing)}
          onSave={save}
          onClose={() => setEditing(undefined)}
        />
      )}
    </>
  )
}

interface PlayerSheetProps {
  player?: Player
  others: Player[]
  onSave: (player: Player) => void
  onClose: () => void
}

function PlayerSheet({ player, others, onSave, onClose }: PlayerSheetProps) {
  const [name, setName] = useState(player?.name ?? '')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const trimmed = name.trim()
  const taken = others.some((p) => p.name.toLowerCase() === trimmed.toLowerCase())

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!trimmed || taken) return
    const base: Player = player ?? { id: newId(), name: '', type: 'human', createdAt: Date.now(), deletedAt: null }
    onSave({ ...base, name: trimmed })
  }

  if (player && confirmDelete) {
    return (
      <Sheet title={`${player.name} löschen?`} onClose={onClose}>
        <p>Vergangene Spiele bleiben im Verlauf erhalten.</p>
        <button className="danger" onClick={() => onSave({ ...player, deletedAt: Date.now() })}>
          Löschen
        </button>
      </Sheet>
    )
  }

  return (
    <Sheet title={player ? 'Spieler bearbeiten' : 'Neuer Spieler'} onClose={onClose}>
      <form onSubmit={submit}>
        <input aria-label="Name" placeholder="Name" maxLength={20} autoComplete="off" autoFocus value={name} onChange={(e) => setName(e.target.value)} />
        <p className="error" role="alert">
          {taken && 'Diesen Namen gibt es schon.'}
        </p>
        <button className="primary" disabled={!trimmed || taken}>
          Sichern
        </button>
      </form>
      {player && (
        <button className="danger" onClick={() => setConfirmDelete(true)}>
          Spieler löschen
        </button>
      )}
    </Sheet>
  )
}
