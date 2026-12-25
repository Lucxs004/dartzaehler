import { useEffect, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import GameSettings, { FormatSettings } from '../components/GameSettings'
import ReorderList from '../components/ReorderList'
import Sheet from '../components/Sheet'
import type { GameConfig, Id, Match, MatchFormat, Player } from '../logic/model'
import { insertSorted, moveItem } from '../logic/order'
import { shuffle } from '../logic/shuffle'
import { getPlayers, newId, saveMatch } from '../storage/db'

const PLAYER_COUNTS = Array.from({ length: 12 }, (_, i) => i + 1)

export default function GameSetupScreen({ onStart, onCancel }: { onStart: (matchId: Id) => void; onCancel: () => void }) {
  const [players, setPlayers] = useState<Player[]>()
  const [playerCount, setPlayerCount] = useState(2)
  const [choosing, setChoosing] = useState(false)
  const [selected, setSelected] = useState<Id[]>([]) // in Wurfreihenfolge
  const [config, setConfig] = useState<GameConfig>({ mode: 'x01', startScore: 501, outRule: 'double' })
  const [format, setFormat] = useState<MatchFormat>({ legsToWinSet: 1, setsToWinMatch: 1 })

  useEffect(() => {
    void getPlayers().then((all) =>
      setPlayers(all.filter((p) => !p.deletedAt).sort((a, b) => a.name.localeCompare(b.name, 'de'))),
    )
  }, [])

  const name = (id: Id) => players?.find((p) => p.id === id)?.name ?? ''

  function changeCount(count: number) {
    setPlayerCount(count)
    setSelected(selected.slice(0, count))
    setChoosing(selected.length < count)
  }

  function toggle(id: Id, all: Player[]) {
    const next = selected.includes(id)
      ? selected.filter((s) => s !== id)
      : insertSorted(selected, id, all.map((p) => p.id))
    setSelected(next)
    if (next.length === playerCount) setChoosing(false)
  }

  async function start() {
    const match: Match = {
      id: newId(),
      status: 'running',
      config,
      format,
      playerIds: selected,
      winnerId: null,
      winnerCorrected: false,
      tournamentId: null,
      createdAt: Date.now(),
      finishedAt: null,
    }
    await saveMatch(match)
    onStart(match.id)
  }

  return (
    <>
      <button className="back" onClick={onCancel}>
        Abbrechen
      </button>
      <h1>Neues Spiel</h1>

      <div className="columns">
        <section>
          <ul className="list">
            <li>
              <label>
                Spieleranzahl
                <select value={playerCount} onChange={(e) => changeCount(Number(e.target.value))}>
                  {PLAYER_COUNTS.map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
            </li>
            <li>
              <button className="accent" onClick={() => setChoosing(true)}>
                <span>{selected.length ? 'Auswahl ändern' : 'Spieler auswählen'}</span>
                <ChevronRight aria-hidden />
              </button>
            </li>
            {selected.length > 1 && (
              <li>
                <button className="accent" onClick={() => setSelected(shuffle(selected))}>
                  Zufällige Reihenfolge
                </button>
              </li>
            )}
          </ul>
          {selected.length > 0 && (
            <>
              <h2 className="list-title">
                {selected.length > 1 ? 'Reihenfolge: Namen gedrückt halten und ziehen, oben fängt an' : 'Spieler'}
              </h2>
              <ReorderList
                items={selected.map((id) => ({ id, name: name(id) }))}
                onMove={(from, to) => setSelected(moveItem(selected, from, to))}
              />
            </>
          )}
        </section>

        <section>
          <GameSettings config={config} onConfig={setConfig} />
          <FormatSettings format={format} onFormat={setFormat} />

          <button className="primary wide" disabled={selected.length !== playerCount} onClick={start}>
            Spiel starten
          </button>
        </section>
      </div>

      {choosing && (
        <Sheet title={`${selected.length} von ${playerCount} Spielern ausgewählt`} closeLabel="Schließen" onClose={() => setChoosing(false)}>
          <ul className="list">
            {players?.map((p) => {
              const on = selected.includes(p.id)
              return (
                <li key={p.id}>
                  <button aria-pressed={on} disabled={!on && selected.length === playerCount} onClick={() => toggle(p.id, players)}>
                    <span>{p.name}</span>
                    {on && <strong className="accent">dabei</strong>}
                  </button>
                </li>
              )
            })}
          </ul>
          {players && players.length < playerCount && <p>Weitere Spieler legst du im Tab „Spieler“ an.</p>}
        </Sheet>
      )}
    </>
  )
}
