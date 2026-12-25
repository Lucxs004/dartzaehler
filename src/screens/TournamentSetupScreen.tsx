import { useEffect, useState } from 'react'
import GameSettings, { FormatSettings } from '../components/GameSettings'
import Segmented from '../components/Segmented'
import Sheet from '../components/Sheet'
import { emptyRounds, emptySlots, fillRandomly, getSlotsError } from '../logic/bracket'
import { getGroupPairs } from '../logic/group'
import type { BracketSize, BracketSlot, GameConfig, Id, MatchFormat, Player, Playoff, Tournament } from '../logic/model'
import { getPlayers, getTournaments, newId, saveTournament } from '../storage/db'

/** Zeile zum An- und Abwählen eines Spielers, höchstens `max`. */
function playerToggle(player: Player, chosen: Id[], onChange: (ids: Id[]) => void, max: number) {
  const on = chosen.includes(player.id)
  return (
    <li key={player.id}>
      <button
        aria-pressed={on}
        disabled={!on && chosen.length >= max}
        onClick={() => onChange(on ? chosen.filter((id) => id !== player.id) : [...chosen, player.id])}
      >
        <span>{player.name}</span>
        {on && <strong className="accent">dabei</strong>}
      </button>
    </li>
  )
}

const PLAYOFF_SIZE = { none: 0, final: 2, semifinal: 4 } as const

export default function TournamentSetupScreen({ onStart, onCancel }: { onStart: (id: Id) => void; onCancel: () => void }) {
  const [players, setPlayers] = useState<Player[]>([])
  const [type, setType] = useState<'knockout' | 'group'>('knockout')
  const [thirdPlace, setThirdPlace] = useState(false)
  const [slots, setSlots] = useState<BracketSlot[]>(emptySlots(8))
  const [editing, setEditing] = useState<number | 'fill'>() // Platz oder zufälliges Auffüllen
  const [chosen, setChosen] = useState<Id[]>([]) // Spieler für das Auffüllen
  const [config, setConfig] = useState<GameConfig>({ mode: 'x01', startScore: 501, outRule: 'double' })
  const [format, setFormat] = useState<MatchFormat>({ legsToWinSet: 1, setsToWinMatch: 1 })
  const [groupIds, setGroupIds] = useState<Id[]>([])
  const [groupFormat, setGroupFormat] = useState<MatchFormat>({ legsToWinSet: 2, setsToWinMatch: 1 })
  const [playoff, setPlayoff] = useState<Playoff>('final')

  useEffect(() => {
    void getPlayers().then((all) =>
      setPlayers(all.filter((p) => !p.deletedAt).sort((a, b) => a.name.localeCompare(b.name, 'de'))),
    )
  }, [])

  const size = slots.length as BracketSize
  const waiting = players.filter((p) => !slots.some((s) => s.type === 'player' && s.playerId === p.id))
  const freeCount = slots.filter((s) => s.type === 'empty').length
  const isGroup = type === 'group'
  const hasThirdPlace = thirdPlace && !(isGroup && playoff === 'none')
  const error = getError()

  function getError(): string | null {
    const count = isGroup ? groupIds.length : slots.filter((s) => s.type === 'player').length
    if (isGroup && count < 3) return 'Wähle 3 oder 4 Spieler.'
    const slotsError = isGroup ? null : getSlotsError(slots)
    if (slotsError) return slotsError
    if (isGroup && playoff === 'semifinal' && count < 4) return 'Das Halbfinale braucht 4 Spieler.'
    if (hasThirdPlace && count < 4) return 'Das Spiel um Platz 3 braucht 4 Spieler.'
    return null
  }

  /** Übliche Vorgabe je Turnierart. */
  function changeType(next: typeof type) {
    setType(next)
    setThirdPlace(next === 'group')
    setFormat({ legsToWinSet: next === 'group' ? 3 : 1, setsToWinMatch: 1 })
  }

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
      ...(isGroup
        ? {
            size: PLAYOFF_SIZE[playoff],
            slots: emptySlots(PLAYOFF_SIZE[playoff]),
            rounds: emptyRounds(PLAYOFF_SIZE[playoff]),
            group: { playerIds: groupIds, format: groupFormat, playoff, matchIds: getGroupPairs(groupIds).map(() => null), deciderId: null },
          }
        : { size, slots, rounds: emptyRounds(size) }),
      ...(hasThirdPlace && { thirdPlace: null }),
      config,
      format,
      createdAt: Date.now(),
    }
    await saveTournament(tournament)
    onStart(tournament.id)
  }

  const thirdPlaceSwitch = (
    <li>
      <button role="switch" aria-checked={thirdPlace} onClick={() => setThirdPlace(!thirdPlace)}>
        Spiel um Platz 3
      </button>
    </li>
  )
  const typeSelect = (
    <li>
      <Segmented label="Turnierart" options={{ knockout: 'K.-o.', group: 'Gruppenphase' }} value={type} onChange={changeType} />
    </li>
  )
  const startButton = (
    <>
      <button className="primary wide" disabled={error !== null} onClick={start}>
        Turnier starten
      </button>
      {error && <p className="list-title">{error}</p>}
    </>
  )

  if (isGroup) {
    return (
      <>
        <button className="back" onClick={onCancel}>
          Abbrechen
        </button>
        <h1>Neues Turnier</h1>
        <div className="columns">
          <section>
            <ul className="list">
              {typeSelect}
              <li>
                <Segmented
                  label="Nach der Gruppe"
                  options={{ none: 'Nur Tabelle', final: 'Finale', semifinal: 'Halbfinale' }}
                  value={playoff}
                  onChange={setPlayoff}
                />
              </li>
              {playoff !== 'none' && thirdPlaceSwitch}
            </ul>
            <GameSettings config={config} onConfig={setConfig} />
            {startButton}
          </section>
          <section>
            <h2 className="list-title">Spieler (3 oder 4)</h2>
            <ul className="list">
              {players.map((p) => playerToggle(p, groupIds, setGroupIds, 4))}
            </ul>
            <h2 className="list-title">Länge der Gruppenspiele</h2>
            <FormatSettings format={groupFormat} onFormat={setGroupFormat} />
            {playoff !== 'none' && (
              <>
                <h2 className="list-title">Länge der Endspiele</h2>
                <FormatSettings format={format} onFormat={setFormat} />
              </>
            )}
          </section>
        </div>
      </>
    )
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
            {typeSelect}
            <li>
              <Segmented
                label="Plätze"
                options={{ '4': '4 Plätze', '8': '8 Plätze', '16': '16 Plätze' }}
                value={String(size) as '4' | '8' | '16'}
                onChange={(value) => changeSize(Number(value) as BracketSize)}
              />
            </li>
            {thirdPlaceSwitch}
          </ul>
          <GameSettings config={config} onConfig={setConfig} />
          <FormatSettings format={format} onFormat={setFormat} />
          {startButton}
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
            {waiting.map((p) => playerToggle(p, chosen, setChosen, freeCount))}
          </ul>
          <button className="primary" onClick={fill}>
            {chosen.length} Spieler verteilen{chosen.length < freeCount && ', Rest Freilos'}
          </button>
        </Sheet>
      )}
    </>
  )
}
