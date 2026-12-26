import { useEffect, useState } from 'react'
import { ChevronRight, Plus } from 'lucide-react'
import GameSettings, { FormatSettings } from '../components/GameSettings'
import OpenGames from '../components/OpenGames'
import PlayerForm from '../components/PlayerForm'
import ReorderList from '../components/ReorderList'
import Sheet from '../components/Sheet'
import { getOpenMatches } from '../logic/match'
import type { GameConfig, Id, Match, MatchFormat, Player } from '../logic/model'
import { sortByName } from '../logic/names'
import { insertSorted, moveItem } from '../logic/order'
import { shuffle } from '../logic/shuffle'
import { getMatches, getPlayers, newId, newPlayer, saveMatch, savePlayer } from '../storage/db'

const MAX_PLAYERS = 12
const PLAYER_COUNTS = Array.from({ length: MAX_PLAYERS }, (_, i) => i + 1)

export default function GameSetupScreen({ onOpen }: { onOpen: (matchId: Id) => void }) {
  const [players, setPlayers] = useState<Player[]>()
  const [openMatches, setOpenMatches] = useState<Match[]>([])
  const [names, setNames] = useState(new Map<Id, string>()) // auch gelöschte Spieler
  const [playerCount, setPlayerCount] = useState(2)
  const [sheet, setSheet] = useState<'choose' | 'new'>()
  const [selected, setSelected] = useState<Id[]>([]) // in Wurfreihenfolge
  const [config, setConfig] = useState<GameConfig>({ mode: 'x01', startScore: 501, outRule: 'double' })
  const [format, setFormat] = useState<MatchFormat>({ legsToWinSet: 1, setsToWinMatch: 1 })

  useEffect(() => {
    void Promise.all([getPlayers(), getMatches()]).then(([all, matches]) => {
      setPlayers(sortByName(all.filter((p) => !p.deletedAt)))
      setNames(new Map(all.map((p) => [p.id, p.name])))
      setOpenMatches(getOpenMatches(matches.filter((m) => !m.tournamentId)).slice(0, 3)) // Turnierspiele stehen beim Turnier
    })
  }, [])

  const name = (id: Id) => players?.find((p) => p.id === id)?.name ?? ''

  function changeCount(count: number) {
    setPlayerCount(count)
    setSelected(selected.slice(0, count))
    setSheet(selected.length < count ? 'choose' : undefined)
  }

  function toggle(id: Id, all: Player[]) {
    const next = selected.includes(id)
      ? selected.filter((s) => s !== id)
      : insertSorted(selected, id, all.map((p) => p.id))
    setSelected(next)
    if (next.length === playerCount) setSheet(undefined)
  }

  /** Der neue Spieler ist gleich dabei. Sind schon alle Plätze belegt, kommt einer dazu. */
  async function addPlayer(name: string) {
    const player = newPlayer(name)
    await savePlayer(player)
    const all = sortByName([...players!, player])
    const next = insertSorted(selected, player.id, all.map((p) => p.id))
    const count = Math.max(playerCount, next.length)
    setPlayers(all)
    setSelected(next)
    setPlayerCount(count)
    setSheet(next.length < count ? 'choose' : undefined)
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
    onOpen(match.id)
  }

  const newPlayerButton = (
    <button className="accent" disabled={!players || selected.length === MAX_PLAYERS} onClick={() => setSheet('new')}>
      <span>Neuen Spieler hinzufügen</span>
      <Plus aria-hidden />
    </button>
  )

  return (
    <>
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
              <button className="accent" onClick={() => setSheet('choose')}>
                <span>{selected.length ? 'Auswahl ändern' : 'Spieler auswählen'}</span>
                <ChevronRight aria-hidden />
              </button>
            </li>
            <li>{newPlayerButton}</li>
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

        <section className="recent left">
          <OpenGames matches={openMatches} name={(id) => names.get(id)} onOpen={onOpen} />
        </section>
      </div>

      {sheet === 'choose' && (
        <Sheet title={`${selected.length} von ${playerCount} Spielern ausgewählt`} closeLabel="Schließen" onClose={() => setSheet(undefined)}>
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
            <li>{newPlayerButton}</li>
          </ul>
        </Sheet>
      )}
      {sheet === 'new' && (
        <Sheet title="Neuer Spieler" onClose={() => setSheet(undefined)}>
          <PlayerForm others={players!} onSave={addPlayer} />
        </Sheet>
      )}
    </>
  )
}
