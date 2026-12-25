import { useEffect, useState } from 'react'
import GameSettings from '../components/GameSettings'
import Segmented from '../components/Segmented'
import Sheet from '../components/Sheet'
import { emptyRounds, emptySlots, fillRandomly, getSlotsError } from '../logic/bracket'
import type { BracketSize, BracketSlot, GameConfig, Id, MatchFormat, Player, Tournament } from '../logic/model'
import { getPlayers, getTournaments, newId, saveTournament } from '../storage/db'

export default function TournamentSetupScreen({ onStart, onCancel }: { onStart: (id: Id) => void; onCancel: () => void }) {
  const [players, setPlayers] = useState<Player[]>([])
  const [slots, setSlots] = useState<BracketSlot[]>(emptySlots(8))
  const [editing, setEditing] = useState<number | 'fill'>() // Platz oder zufälliges Auffüllen
  const [chosen, setChosen] = useState<Id[]>([]) // Spieler für das Auffüllen
  const [config, setConfig] = useState<GameConfig>({ mode: 'x01', startScore: 501, outRule: 'double' })
  const [format, setFormat] = useState<MatchFormat>({ legsToWinSet: 1, setsToWinMatch: 1 })

  useEffect(() => {
    void getPlayers().then((all) =>
      setPlayers(all.filter((p) => !p.deletedAt).sort((a, b) => a.name.localeCompare(b.name, 'de'))),
    )
  }, [])

  const size = slots.length as BracketSize
  const waiting = players.filter((p) => !slots.some((s) => s.type === 'player' && s.playerId === p.id))
  const freeCount = slots.filter((s) => s.type === 'empty').length
  const error = getSlotsError(slots)

  const label = (slot: BracketSlot) => {
    if (slot.type === 'player') return players.find((p) => p.id === slot.playerId)?.name
    return <span className="open">{slot.type === 'bye' ? 'Freilos' : 'Platz antippen'}</span>
  }

  function changeSize(next: BracketSize) {
    setSlots(emptySlots(next).map((empty, i) => slots[i] ?? empty))
  }

  function setSlot(slot: BracketSlot) {
    setSlots(slots.map((s, i) => (i === editing ? slot : s)))
    setEditing(undefined)
  }

  function fill() {
    setSlots(fillRandomly(slots, chosen))
    setEditing(undefined)
  }

  async function start() {
    const day = `Turnier vom ${new Date().toLocaleDateString('de')}`
    const sameDay = (await getTournaments()).filter((t) => t.name.startsWith(day)).length
    const tournament: Tournament = {
      id: newId(),
      name: sameDay ? `${day} (${sameDay + 1})` : day,
      size,
      config,
      format,
      slots,
      rounds: emptyRounds(size),
      createdAt: Date.now(),
    }
    await saveTournament(tournament)
    onStart(tournament.id)
  }

  return (
    <>
      <button className="back" onClick={onCancel}>
        Abbrechen
      </button>
      <h1>Neues Turnier</h1>

      <div className="columns">
        <section>
          <ul className="list">
            <li>
              <Segmented
                label="Plätze"
                options={{ '4': '4 Plätze', '8': '8 Plätze', '16': '16 Plätze' }}
                value={String(size) as '4' | '8' | '16'}
                onChange={(value) => changeSize(Number(value) as BracketSize)}
              />
            </li>
          </ul>
          <GameSettings config={config} format={format} onConfig={setConfig} onFormat={setFormat} />
          <button className="primary wide" disabled={error !== null} onClick={start}>
            Turnier starten
          </button>
          {error && <p className="list-title">{error}</p>}
        </section>

        <section>
          <ul className="list">
            <li>
              <button
                className="accent"
                disabled={freeCount === 0}
                onClick={() => {
                  setChosen([])
                  setEditing('fill')
                }}
              >
                Freie Plätze zufällig auffüllen
              </button>
            </li>
          </ul>
          <div className="slots">
            {slots.map(
              (_, i) =>
                i % 2 === 0 && (
                  <div key={i}>
                    <h2 className="list-title">Spiel {i / 2 + 1}</h2>
                    <ul className="list">
                      {[i, i + 1].map((k) => (
                        <li key={k}>
                          <button onClick={() => setEditing(k)}>{label(slots[k])}</button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ),
            )}
          </div>
        </section>
      </div>

      {typeof editing === 'number' && (
        <Sheet title={`Platz ${editing + 1}`} onClose={() => setEditing(undefined)}>
          <ul className="list">
            {waiting.map((p) => (
              <li key={p.id}>
                <button onClick={() => setSlot({ type: 'player', playerId: p.id })}>{p.name}</button>
              </li>
            ))}
            <li>
              <button className="accent" onClick={() => setSlot({ type: 'bye' })}>
                Freilos
              </button>
            </li>
          </ul>
          {slots[editing].type !== 'empty' && (
            <button className="danger" onClick={() => setSlot({ type: 'empty' })}>
              Platz leeren
            </button>
          )}
        </Sheet>
      )}

      {editing === 'fill' && (
        <Sheet title="Wer spielt noch mit?" onClose={() => setEditing(undefined)}>
          {waiting.length === 0 && <p>Alle Spieler sind gesetzt, der Rest wird Freilos.</p>}
          <ul className="list">
            {waiting.map((p) => {
              const on = chosen.includes(p.id)
              return (
                <li key={p.id}>
                  <button
                    aria-pressed={on}
                    disabled={!on && chosen.length === freeCount}
                    onClick={() => setChosen(on ? chosen.filter((id) => id !== p.id) : [...chosen, p.id])}
                  >
                    <span>{p.name}</span>
                    {on && <strong className="accent">dabei</strong>}
                  </button>
                </li>
              )
            })}
          </ul>
          <button className="primary" onClick={fill}>
            {chosen.length} Spieler verteilen{chosen.length < freeCount && ', Rest Freilos'}
          </button>
        </Sheet>
      )}
    </>
  )
}
