import { useEffect, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import Segmented from '../components/Segmented'
import Sheet from '../components/Sheet'
import type { GameConfig, Id, Match, OutRule, Player } from '../logic/model'
import { shuffle } from '../logic/shuffle'
import { getPlayers, newId, saveMatch } from '../storage/db'

const START_SCORES = Array.from({ length: 10 }, (_, i) => 101 + i * 100)
const TO_WIN = Array.from({ length: 10 }, (_, i) => i + 1)
const PLAYER_COUNTS = [1, 2, 3, 4, 5, 6, 7, 8]

export default function GameSetupScreen({ onStart, onCancel }: { onStart: (matchId: Id) => void; onCancel: () => void }) {
  const [players, setPlayers] = useState<Player[]>()
  const [playerCount, setPlayerCount] = useState(2)
  const [choosing, setChoosing] = useState(false)
  const [selected, setSelected] = useState<Id[]>([]) // in Wurfreihenfolge
  const [mode, setMode] = useState<GameConfig['mode']>('x01')
  const [startScore, setStartScore] = useState(501)
  const [outRule, setOutRule] = useState<OutRule>('double')
  const [formatType, setFormatType] = useState<'firstTo' | 'bestOf'>('firstTo')
  const [legs, setLegs] = useState(1)
  const [sets, setSets] = useState(1)

  useEffect(() => {
    void getPlayers().then((all) =>
      setPlayers(all.filter((p) => !p.deletedAt).sort((a, b) => a.name.localeCompare(b.name, 'de'))),
    )
  }, [])

  const name = (id: Id) => players?.find((p) => p.id === id)?.name

  function changeCount(count: number) {
    setPlayerCount(count)
    setSelected(selected.slice(0, count))
    setChoosing(selected.length < count)
  }

  function toggle(id: Id) {
    const next = selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id]
    setSelected(next)
    if (next.length === playerCount) setChoosing(false)
  }

  async function start() {
    const match: Match = {
      id: newId(),
      status: 'running',
      config: mode === 'x01' ? { mode, startScore, outRule } : { mode },
      format: { legsToWinSet: legs, setsToWinMatch: sets },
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

  const toWinSelect = (label: string, value: number, onChange: (n: number) => void) => (
    <li>
      <label>
        {label}
        <select value={value} onChange={(e) => onChange(Number(e.target.value))}>
          {TO_WIN.map((n) => (
            // Gespeichert wird immer "First to n", "Best of" ändert nur die Beschriftung.
            <option key={n} value={n}>
              {formatType === 'firstTo' ? n : 2 * n - 1}
            </option>
          ))}
        </select>
      </label>
    </li>
  )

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
            {selected.map((id, i) => (
              <li key={id} className="hint">
                {i + 1}. {name(id)}
              </li>
            ))}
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
        </section>

        <section>
          <ul className="list">
            <li>
              <Segmented label="Modus" options={{ x01: 'X01', cricket: 'Cricket' }} value={mode} onChange={setMode} />
            </li>
            {mode === 'x01' && (
              <>
                <li>
                  <label>
                    Startpunkte
                    <select value={startScore} onChange={(e) => setStartScore(Number(e.target.value))}>
                      {START_SCORES.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                </li>
                <li>
                  <Segmented label="Out-Regel" options={{ single: 'Single-Out', double: 'Double-Out' }} value={outRule} onChange={setOutRule} />
                </li>
              </>
            )}
          </ul>

          <ul className="list">
            <li>
              <Segmented label="Format" options={{ firstTo: 'First to', bestOf: 'Best of' }} value={formatType} onChange={setFormatType} />
            </li>
            {toWinSelect('Legs', legs, setLegs)}
            {toWinSelect('Sets', sets, setSets)}
          </ul>

          <button className="primary wide" disabled={selected.length !== playerCount} onClick={start}>
            Spiel starten
          </button>
        </section>
      </div>

      {choosing && (
        <Sheet title={`${selected.length} von ${playerCount} Spielern, in Wurfreihenfolge antippen`} closeLabel="Schließen" onClose={() => setChoosing(false)}>
          <ul className="list">
            {players?.map((p) => {
              const position = selected.indexOf(p.id) + 1
              return (
                <li key={p.id}>
                  <button aria-pressed={position > 0} disabled={!position && selected.length === playerCount} onClick={() => toggle(p.id)}>
                    <span>{p.name}</span>
                    {position > 0 && <strong className="accent">{position}</strong>}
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
