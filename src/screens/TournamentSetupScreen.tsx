import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import GameSettings, { FormatSettings, StartScoreRow } from '../components/GameSettings'
import PlayerForm from '../components/PlayerForm'
import RecentTournaments from '../components/RecentTournaments'
import ReorderList from '../components/ReorderList'
import Segmented from '../components/Segmented'
import Sheet from '../components/Sheet'
import { emptyRounds, emptySlots, fillRandomly, getSlotsError } from '../logic/bracket'
import { getGroupPairs, getLeaguePairs } from '../logic/group'
import {
  TOURNAMENT_NAME_LENGTH,
  type BracketSize,
  type BracketSlot,
  type GameConfig,
  type GroupPlan,
  type Id,
  type MatchFormat,
  type Player,
  type Playoff,
  type Tournament,
} from '../logic/model'
import { getFreeName, isNameTaken, sortByName } from '../logic/names'
import { moveItem } from '../logic/order'
import { shuffle } from '../logic/shuffle'
import { getPlayers, getTournaments, newId, newPlayer, savePlayer, saveTournament } from '../storage/db'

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

const newPlan = (playerIds: Id[], getPairs = getGroupPairs): GroupPlan => ({ playerIds, matchIds: getPairs(playerIds).map(() => null), deciderId: null })

const PLAYOFF_SIZE = { none: 0, final: 2, semifinal: 4 } as const

export default function TournamentSetupScreen({ onOpen }: { onOpen: (id: Id) => void }) {
  const [players, setPlayers] = useState<Player[]>([])
  const [tournaments, setTournaments] = useState<Tournament[]>()
  const [name, setName] = useState('')
  const [today] = useState(() => new Date().toLocaleDateString('de'))
  const [type, setType] = useState<'knockout' | 'group' | 'league'>('knockout')
  const [thirdPlace, setThirdPlace] = useState(false)
  const [slots, setSlots] = useState<BracketSlot[]>(emptySlots(8))
  const [editing, setEditing] = useState<number | 'fill'>() // Platz oder zufälliges Auffüllen
  const [chosen, setChosen] = useState<Id[]>([]) // Spieler für das Auffüllen
  const [adding, setAdding] = useState(false) // neuer Spieler
  const [config, setConfig] = useState<GameConfig>({ mode: 'x01', startScore: 501, outRule: 'double' })
  const [startScores, setStartScores] = useState<NonNullable<Tournament['startScores']>>({}) // leer = wie die übrigen Spiele
  const [format, setFormat] = useState<MatchFormat>({ legsToWinSet: 1, setsToWinMatch: 1 })
  const [groupCount, setGroupCount] = useState<1 | 2>(1)
  const [groupIds, setGroupIds] = useState<Id[]>([]) // bei zwei Gruppen erst A, dann B
  const [groupFormat, setGroupFormat] = useState<MatchFormat>({ legsToWinSet: 2, setsToWinMatch: 1 })
  const [playoff, setPlayoff] = useState<Playoff>('final')

  useEffect(() => {
    void getPlayers().then((all) => setPlayers(sortByName(all.filter((p) => !p.deletedAt))))
    void getTournaments().then(setTournaments)
  }, [])

  const size = slots.length as BracketSize
  const waiting = players.filter((p) => !slots.some((s) => s.type === 'player' && s.playerId === p.id))
  const freeCount = slots.filter((s) => s.type === 'empty').length
  const isLeague = type === 'league'
  const isGroup = type === 'group' || isLeague
  const twoGroups = groupCount === 2 && !isLeague
  const hasSemifinal = !isGroup || playoff === 'semifinal'
  const hasThirdPlace = thirdPlace && !(isGroup && playoff === 'none')
  const minPlayers = isLeague ? 5 : twoGroups ? 6 : 3
  const maxPlayers = twoGroups || isLeague ? 12 : 6
  const sizeA = twoGroups ? Math.ceil(groupIds.length / 2) : groupIds.length
  const groups = twoGroups ? [groupIds.slice(0, sizeA), groupIds.slice(sizeA)] : [groupIds]
  const groupMatches = isLeague ? groupIds.length : groups.reduce((sum, { length: n }) => sum + (n * (n - 1)) / 2, 0)
  const defaultName = getFreeName(`Turnier vom ${today}`, tournaments ?? [])
  const error = getError()

  function getError(): string | null {
    if (isNameTaken(name, tournaments ?? [])) return 'Diesen Turniernamen gibt es schon.'
    const count = isGroup ? groupIds.length : slots.filter((s) => s.type === 'player').length
    if (isGroup && count < minPlayers) return `Wähle ${minPlayers} bis ${maxPlayers} Spieler.`
    const slotsError = isGroup ? null : getSlotsError(slots)
    if (slotsError) return slotsError
    if (isGroup && playoff === 'semifinal' && count < 4) return 'Das Halbfinale braucht 4 Spieler.'
    if (hasThirdPlace && count < 4) return 'Das Spiel um Platz 3 braucht 4 Spieler.'
    return null
  }

  /** Übliche Vorgabe je Turnierart. */
  function changeType(next: typeof type) {
    setType(next)
    setThirdPlace(next !== 'knockout')
    setFormat({ legsToWinSet: next === 'knockout' ? 1 : 3, setsToWinMatch: 1 })
    setPlayoff(next === 'league' || groupCount === 2 ? 'semifinal' : 'final')
    if (next === 'group' && groupCount === 1) setGroupIds(groupIds.slice(0, 6))
  }

  function changeGroups(two: boolean) {
    setGroupCount(two ? 2 : 1)
    setPlayoff(two ? 'semifinal' : 'final')
    if (!two) setGroupIds(groupIds.slice(0, 6))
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

  /** Der neue Spieler ist gleich dabei: in der Gruppe, auf dem angetippten Platz oder beim Auffüllen. */
  async function addPlayer(playerName: string) {
    const player = newPlayer(playerName)
    await savePlayer(player)
    setPlayers(sortByName([...players, player]))
    setAdding(false)
    if (isGroup) setGroupIds([...groupIds, player.id])
    else if (editing === 'fill') setChosen([...chosen, player.id])
    else setSlot({ type: 'player', playerId: player.id })
  }

  async function start() {
    const tournament: Tournament = {
      id: newId(),
      name: name.trim() || defaultName,
      ...(isGroup
        ? {
            size: PLAYOFF_SIZE[playoff],
            slots: emptySlots(PLAYOFF_SIZE[playoff]),
            rounds: emptyRounds(PLAYOFF_SIZE[playoff]),
            group: { ...(isLeague ? { ...newPlan(shuffle(groupIds), getLeaguePairs), league: true } : newPlan(groups[0])), format: groupFormat, playoff, ...(twoGroups && { second: newPlan(groups[1]) }) },
          }
        : { size, slots, rounds: emptyRounds(size) }),
      ...(hasThirdPlace && { thirdPlace: null }),
      config,
      ...(config.mode === 'x01' && { startScores: hasSemifinal ? startScores : { final: startScores.final } }),
      format,
      createdAt: Date.now(),
    }
    await saveTournament(tournament)
    onOpen(tournament.id)
  }

  const thirdPlaceSwitch = (
    <li>
      <button role="switch" aria-checked={thirdPlace} onClick={() => setThirdPlace(!thirdPlace)}>
        Spiel um Platz 3
      </button>
    </li>
  )
  const newPlayerRow = (full: boolean) => (
    <li>
      <button className="accent" disabled={full} onClick={() => setAdding(true)}>
        <span>Neuen Spieler hinzufügen</span>
        <Plus aria-hidden />
      </button>
    </li>
  )
  const newPlayerSheet = adding && (
    <Sheet title="Neuer Spieler" onClose={() => setAdding(false)}>
      <PlayerForm others={players} onSave={addPlayer} />
    </Sheet>
  )
  const nameInput = (
    <li>
      <label>
        Name
        <input
          placeholder={defaultName}
          maxLength={TOURNAMENT_NAME_LENGTH}
          autoComplete="off"
          enterKeyHint="done"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        />
      </label>
    </li>
  )
  const typeSelect = (
    <li>
      <Segmented label="Turnierart" options={{ knockout: 'K.-o.', group: 'Gruppenphase', league: 'Champions League' }} value={type} onChange={changeType} />
    </li>
  )
  const gameSettings = (
    <GameSettings config={config} onConfig={setConfig}>
      {config.mode === 'x01' && hasSemifinal && (
        <StartScoreRow
          label="Startpunkte im Halbfinale"
          value={startScores.semifinal ?? config.startScore}
          onChange={(semifinal) => setStartScores({ ...startScores, semifinal })}
        />
      )}
      {config.mode === 'x01' && !(isGroup && playoff === 'none') && (
        <StartScoreRow
          label="Startpunkte im Finale"
          value={startScores.final ?? config.startScore}
          onChange={(final) => setStartScores({ ...startScores, final })}
        />
      )}
    </GameSettings>
  )
  const startButton = (
    <>
      <button className="primary wide" disabled={error !== null || !tournaments} onClick={start}>
        {isLeague ? 'Auslosen und starten' : 'Turnier starten'}
      </button>
      {error && <p className="list-title">{error}</p>}
    </>
  )

  if (isGroup) {
    return (
      <>
        <h1>Neues Turnier</h1>
        <div className="columns">
          <section>
            <ul className="list">
              {nameInput}
              {typeSelect}
              {!isLeague && (
                <li>
                  <Segmented
                    label="Gruppen"
                    options={{ one: 'Eine Gruppe', two: 'Zwei Gruppen' }}
                    value={twoGroups ? 'two' : 'one'}
                    onChange={(value) => changeGroups(value === 'two')}
                  />
                </li>
              )}
              <li>
                <Segmented
                  label="Nach der Tabelle"
                  options={{ ...(!isLeague && !twoGroups && { none: 'Nur Tabelle' }), final: 'Nur Finale', semifinal: 'Mit Halbfinale' }}
                  value={playoff}
                  onChange={setPlayoff}
                />
              </li>
              {playoff !== 'none' && thirdPlaceSwitch}
            </ul>
            <p className="list-title">
              {isLeague && 'Eine Tabelle, jeder hat 2 Spiele gegen ausgeloste Gegner. '}
              {playoff === 'final' && `${twoGroups ? 'Die beiden Gruppensieger' : 'Platz 1 und 2'} spielen direkt das Finale.`}
              {playoff === 'semifinal' && `${twoGroups ? 'Die ersten 2 jeder Gruppe' : 'Die besten 4'} kommen ins Halbfinale.`}
              {playoff === 'none' && 'Es gewinnt der Erste der Tabelle.'}
            </p>
            {gameSettings}
            {startButton}
          </section>
          <section>
            <h2 className="list-title">Spieler ({minPlayers} bis {maxPlayers})</h2>
            <ul className="list">
              {players.map((p) => playerToggle(p, groupIds, setGroupIds, maxPlayers))}
              {newPlayerRow(groupIds.length >= maxPlayers)}
            </ul>
            {twoGroups && groupIds.length >= 6 && (
              <>
                <h2 className="list-title">Gruppen A und B: Namen gedrückt halten und ziehen</h2>
                <ReorderList
                  items={groupIds.map((id) => ({ id, name: players.find((p) => p.id === id)?.name ?? '' }))}
                  onMove={(from, to) => setGroupIds(moveItem(groupIds, from, to))}
                  label={(i) => (i < sizeA ? `A${i + 1}` : `B${i - sizeA + 1}`)}
                />
                <ul className="list">
                  <li>
                    <button className="accent" onClick={() => setGroupIds(shuffle(groupIds))}>
                      Gruppen auslosen
                    </button>
                  </li>
                </ul>
              </>
            )}
            <h2 className="list-title">Länge der {isLeague ? 'Ligaspiele' : 'Gruppenspiele'}{groupMatches > 0 && ` (${groupMatches} Spiele)`}</h2>
            <FormatSettings format={groupFormat} onFormat={setGroupFormat} />
            {playoff !== 'none' && (
              <>
                <h2 className="list-title">Länge der Endspiele</h2>
                <FormatSettings format={format} onFormat={setFormat} />
              </>
            )}
          </section>
          <section className="recent left">
            <RecentTournaments onOpen={onOpen} />
          </section>
        </div>
        {newPlayerSheet}
      </>
    )
  }

  return (
    <>
      <h1>Neues Turnier</h1>

      <div className="columns">
        <section>
          <ul className="list">
            {nameInput}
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
          {gameSettings}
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

        <section className="recent">
          <RecentTournaments onOpen={onOpen} />
        </section>
      </div>

      {typeof editing === 'number' && !adding && (
        <Sheet title={`Platz ${editing + 1}`} onClose={() => setEditing(undefined)}>
          <ul className="list">
            {waiting.map((p) => (
              <li key={p.id}>
                <button onClick={() => setSlot({ type: 'player', playerId: p.id })}>{p.name}</button>
              </li>
            ))}
            {newPlayerRow(false)}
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

      {editing === 'fill' && !adding && (
        <Sheet title="Wer spielt noch mit?" onClose={() => setEditing(undefined)}>
          {waiting.length === 0 && <p>Alle Spieler sind gesetzt, der Rest wird Freilos.</p>}
          <ul className="list">
            {waiting.map((p) => playerToggle(p, chosen, setChosen, freeCount))}
            {newPlayerRow(chosen.length >= freeCount)}
          </ul>
          <button className="primary" onClick={fill}>
            {chosen.length} Spieler verteilen{chosen.length < freeCount && ', Rest Freilos'}
          </button>
        </Sheet>
      )}
      {newPlayerSheet}
    </>
  )
}
